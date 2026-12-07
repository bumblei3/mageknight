import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { eventBus } from '../eventBus';
import { GAME_EVENTS } from '../constants';
import { hexShaderManager, HexShaderManager } from './HexShaders';
import { PostProcessingManager, PostProcessingOptions } from './PostProcessing';
import { ParticleSystemManager } from './ParticleSystem';
import { SpriteAnimationSystem, createHeroAtlasConfig, createEnemyAtlasConfig, createSpellEffectAtlasConfig } from './SpriteAnimation';
import { DynamicLightingManager } from './DynamicLighting';

export class Game3D {
    private game: any;
    private listeners: Function[] = []; // Store cleanup functions
    public enabled: boolean = false;
    private container: HTMLElement | null = null;

    // Three.js Components
    private scene: THREE.Scene | null = null;
    private camera: THREE.PerspectiveCamera | null = null;
    private renderer: THREE.WebGLRenderer | null = null;
    private controls: OrbitControls | null = null;
    private animationId: number | null = null;

    // Geometry cache for performance (reuse across renders)
    private geometryCache: Map<string, THREE.BufferGeometry> = new Map();
    private hexMeshes: Map<string, THREE.Group> = new Map();
    private clock: THREE.Clock = new THREE.Clock();
    private waterMaterials: THREE.ShaderMaterial[] = [];

    // Shader System
    private shaderManager: HexShaderManager = hexShaderManager;

    // Post-Processing
    private postProcessing: PostProcessingManager | null = null;

    // Particle System
    private particleSystem: ParticleSystemManager | null = null;

    // Sprite Animation System
    private spriteAnimation: SpriteAnimationSystem | null = null;

    // Dynamic Lighting System
    private dynamicLighting: DynamicLightingManager | null = null;

    // Animation state tracking
    private heroSpriteId: string = 'hero-sprite';
    private enemySpriteIds: Map<string, string> = new Map();
    private heroToken: THREE.Group | null = null;
    private enemyTokens: Map<string, THREE.Group> = new Map();
    private cameraFramed: boolean = false;
    private heroState: 'idle' | 'move' | 'attack' | 'cast' | 'hurt' | 'death' | 'spawn' = 'idle';
    private heroAnimTimeout: NodeJS.Timeout | null = null;

    // Interaction
    private raycaster: THREE.Raycaster;
    private mouse: THREE.Vector2;
    private hoveredHex: THREE.Object3D | null = null;
    private hoveredTerrain: string | null = null;

    // Reusable vectors to avoid per-frame allocations
    private cameraPos: THREE.Vector3 = new THREE.Vector3();
    private boundAnimate: () => void;
    private boundOnMouseMove: (e: MouseEvent) => void;
    private boundOnClick: (e: MouseEvent) => void;

    constructor(game: any) {
        this.game = game;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.boundAnimate = this.animate.bind(this);
        this.boundOnMouseMove = this.onMouseMove.bind(this);
        this.boundOnClick = this.onClick.bind(this);
    }

    init(containerId: string): void {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.warn('3D container not found');
            return;
        }

        // 1. Setup Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB); // Sky blue
        this.scene.fog = new THREE.Fog(0x87CEEB, 10, 50);

        // 2. Setup Camera
        const width = window.innerWidth;
        const height = window.innerHeight;
        this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
        this.camera.position.set(0, 10, 10);
        this.camera.lookAt(0, 0, 0);

        // Initialize Shader Manager with camera
        this.shaderManager.setCamera(this.camera);

        // 3. Setup Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Softer shadows
        this.container.appendChild(this.renderer.domElement);

        // Initialize Post-Processing (optional; fall back to direct render if it fails)
        try {
            this.postProcessing = new PostProcessingManager(
                this.renderer,
                this.scene!,
                this.camera!
            );
        } catch (e) {
            console.warn('Post-processing init failed, using direct render:', e);
            this.postProcessing = null;
        }

        // Initialize Particle System
        this.particleSystem = new ParticleSystemManager(this.renderer, this.scene!);
        // Create ambient particles
        this.particleSystem.createAmbientParticles(new THREE.Vector3(0, 0, 0), 3000);

        // Initialize Sprite Animation System
        this.spriteAnimation = new SpriteAnimationSystem(this.renderer, this.scene!, this.camera!);
        // Register default atlases (will load async)
        this.initializeSpriteAtlases();

        // Initialize Dynamic Lighting System
        this.dynamicLighting = new DynamicLightingManager(this.renderer, this.scene!, this.camera!);

        // Interaction Listeners
        this.renderer.domElement.addEventListener('mousemove', this.boundOnMouseMove);
        this.renderer.domElement.addEventListener('click', this.boundOnClick);

        // 5. Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;

        // 6. Initial Render
        this.renderMap();

        // 7. Handle Resize
        window.addEventListener('resize', this.onWindowResize.bind(this));

        // 8. Event Listeners
        const onHeroMove = (data: any) => {
            if (this.enabled) {
                this.animateHeroToPosition(data.to);
            }
        };

        const onMapUpdate = (data: any) => {
            if (this.enabled && data.message && (data.message.includes('Neues Gebiet') || data.message.includes('Szenario'))) {
                this.renderMap();
            }
        };

        const onTimeChange = (data: any) => {
            if (this.enabled) {
                this.updateLighting();
            }
        };

        const onVolkareUpdate = (data: any) => {
            if (this.enabled) {
                this.renderVolkare();
            }
        };

        // Particle effects for combat & spells
        const onCombatDamage = (data: any) => {
            if (this.enabled && this.particleSystem && data.position) {
                const pos = new THREE.Vector3(data.position.x, 0.5, data.position.z);
                const dir = data.direction ? new THREE.Vector3(data.direction.x, 0, data.direction.z).normalize() : new THREE.Vector3(1, 0, 0);
                this.particleSystem.createCombatImpact(pos, dir);
            }
        };

        const onCombatBlock = (data: any) => {
            if (this.enabled && this.particleSystem && data.position) {
                const pos = new THREE.Vector3(data.position.x, 0.5, data.position.z);
                // Block: small sparkle effect at impact point
                const system = this.particleSystem.createSystem('block-' + Date.now(), {
                    position: pos,
                    particleType: 1,
                    lifeTime: 0.8,
                    speed: 6.0,
                    spread: 1.5,
                    radius: 0.2,
                    maxParticles: 300,
                    particleSize: 0.08,
                    gravity: new THREE.Vector3(0, -5, 0),
                });
                // Auto-remove after short time
                if (system) setTimeout(() => this.particleSystem?.removeSystem('block-' + (Date.now() - 100)), 1000);
            }
        };

        const onCardPlayed = (data: any) => {
            if (this.enabled && this.particleSystem && data.position) {
                const pos = new THREE.Vector3(data.position.x, 0.5, data.position.z);
                // Spell card effect
                this.particleSystem.createSpellEffect(pos);
            }
        };

        const onManaSourceUpdated = (data: any) => {
            if (this.enabled && this.particleSystem && data.position) {
                const pos = new THREE.Vector3(data.position.x, 0.5, data.position.z);
                const color = data.color ? new THREE.Color(data.color) : new THREE.Color(0x00ffff);
                this.particleSystem.createManaGatherEffect(pos, color);
            }
        };

        eventBus.on(GAME_EVENTS.HERO_MOVED, onHeroMove);
        eventBus.on(GAME_EVENTS.LOG_ADDED, onMapUpdate);
        eventBus.on(GAME_EVENTS.TIME_CHANGED, onTimeChange);
        eventBus.on(GAME_EVENTS.PHASE_CHANGED, onTimeChange);
        eventBus.on('VOLKARE_UPDATED', onVolkareUpdate);
        eventBus.on(GAME_EVENTS.COMBAT_DAMAGE, onCombatDamage);
        eventBus.on(GAME_EVENTS.COMBAT_BLOCK, onCombatBlock);
        eventBus.on(GAME_EVENTS.CARD_PLAYED, onCardPlayed);
        eventBus.on(GAME_EVENTS.MANA_SOURCE_UPDATED, onManaSourceUpdated);

        this.listeners.push(() => {
            eventBus.off(GAME_EVENTS.HERO_MOVED, onHeroMove);
            eventBus.off(GAME_EVENTS.LOG_ADDED, onMapUpdate);
            eventBus.off(GAME_EVENTS.TIME_CHANGED, onTimeChange);
            eventBus.off(GAME_EVENTS.PHASE_CHANGED, onTimeChange);
            eventBus.off('VOLKARE_UPDATED', onVolkareUpdate);
            eventBus.off(GAME_EVENTS.COMBAT_DAMAGE, onCombatDamage);
            eventBus.off(GAME_EVENTS.COMBAT_BLOCK, onCombatBlock);
            eventBus.off(GAME_EVENTS.CARD_PLAYED, onCardPlayed);
            eventBus.off(GAME_EVENTS.MANA_SOURCE_UPDATED, onManaSourceUpdated);

            if (this.renderer) {
                this.renderer.domElement.removeEventListener('mousemove', this.boundOnMouseMove);
                this.renderer.domElement.removeEventListener('click', this.boundOnClick);
            }
        });

        console.log('Game3D initialized (Active)');
    }

    private async initializeSpriteAtlases(): Promise<void> {
        if (!this.spriteAnimation) return;

        try {
            // Register hero atlas (placeholder texture - replace with actual sprite sheet)
            await this.spriteAnimation.registerAtlas('hero', createHeroAtlasConfig('assets/sprites/hero.png'));

            // Register enemy atlases
            await this.spriteAnimation.registerAtlas('enemy-orc', createEnemyAtlasConfig('assets/sprites/enemy-orc.png', 'orc'));
            await this.spriteAnimation.registerAtlas('enemy-dragon', createEnemyAtlasConfig('assets/sprites/enemy-dragon.png', 'dragon'));
            await this.spriteAnimation.registerAtlas('enemy-phantom', createEnemyAtlasConfig('assets/sprites/enemy-phantom.png', 'phantom'));
            await this.spriteAnimation.registerAtlas('enemy-guardian', createEnemyAtlasConfig('assets/sprites/enemy-guardian.png', 'guardian'));

            // Spell effects
            await this.spriteAnimation.registerAtlas('spells', createSpellEffectAtlasConfig('assets/sprites/spells.png'));

            console.log('Sprite atlases registered successfully');
        } catch (error) {
            console.warn('Failed to load sprite atlases (expected if assets not present):', error);
        }
    }

    private mouseMoved: boolean = false;

    // Interaction Handlers
    onMouseMove(event: MouseEvent): void {
        if (!this.renderer) return;

        // Calculate mouse position in normalized device coordinates (-1 to +1) based on canvas size
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        this.mouseMoved = true;
    }

    onClick(event: MouseEvent): void {
        if (!this.enabled || !this.hoveredHex) return;

        // Perform interaction based on click
        const userData = this.hoveredHex.userData;
        if (userData && typeof userData.q === 'number' && typeof userData.r === 'number') {
            const { q, r } = userData;
            console.log(`3D Click on Hex: q=${q}, r=${r}`);

            // Delegate to existing game methods
            if (this.game.interactionController) {
                this.game.interactionController.selectHex(q, r);
            }
            if (this.game.movementMode) {
                this.game.moveHero(q, r);
            }
        }
    }

    handleHoverInteraction(): void {
        if (!this.camera || !this.scene) return;
        if (!this.mouseMoved) return;
        this.mouseMoved = false;

        this.raycaster.setFromCamera(this.mouse, this.camera);

        // Find intersections with Hex Groups
        // Note: Hexes are groups, so we intersect recursively but identify the parent group
        const intersects = this.raycaster.intersectObjects(this.scene.children, true);

        let targetHex: THREE.Object3D | null = null;
        let targetTerrain: string | null = null;

        for (const intersect of intersects) {
            // Traverse up to find the Group representing the hex
            let obj = intersect.object;
            while (obj.parent && obj.parent !== this.scene) {
                if (obj.parent.userData && obj.parent.userData.isHex) {
                    targetHex = obj.parent;
                    targetTerrain = obj.parent.userData.terrain || null;
                    break;
                }
                obj = obj.parent;
            }
            if (targetHex) break;
        }

        if (this.hoveredHex !== targetHex) {
            // Restore previous
            if (this.hoveredHex && this.hoveredTerrain) {
                this.shaderManager.setHexHighlight(this.hoveredTerrain, false);
            }

            this.hoveredHex = targetHex;
            this.hoveredTerrain = targetTerrain;

            // Highlight new
            if (this.hoveredHex && this.hoveredTerrain) {
                this.shaderManager.setHexHighlight(this.hoveredTerrain, true, false);
            }
        }
    }

    renderMap(): void {
        if (!this.scene || !this.game.hexGrid) return;
        // ... (rest of renderMap)

        console.log(`Game3D: Rendering map with ${this.game.hexGrid.hexes.size} hexes`);

        // Clear existing meshes
        this.hexMeshes.forEach(mesh => this.scene!.remove(mesh));
        this.hexMeshes.clear();

        const grid = this.game.hexGrid;
        const scale = 0.02;

        for (const hex of grid.hexes.values()) {
            const pixel = grid.axialToPixelOffset(hex.q, hex.r);
            const group = this.createHexGroup(hex, grid.hexSize || 40, scale);

            group.position.set(pixel.x * scale, 0, pixel.y * scale);

            this.scene.add(group);
            this.hexMeshes.set(`${hex.q},${hex.r}`, group as any);
        }

        this.updateLighting();
        this.renderHero();
        this.renderVolkare();
        this.renderEnemies();
        this.centerCameraOnHero();
    }

    createHexGroup(hex: any, hexSize: number, scale: number): THREE.Group {
        const group = new THREE.Group();
        group.userData = { isHex: true, q: hex.q, r: hex.r }; // Metadata for interaction
        const baseSize = hexSize * 0.95 * scale;

        let material: THREE.Material = new THREE.MeshBasicMaterial(); // placeholder, will be replaced
        let yOffset = 0;

        // Custom Geometries based on Terrain (cached for performance)
        const cacheKey = hex.terrain;
        let geometry = this.geometryCache.get(cacheKey);
        if (!geometry) {
            if (hex.terrain === 'mountains') {
                geometry = new THREE.ConeGeometry(baseSize, baseSize * 2, 5);
                yOffset = baseSize;
            } else if (hex.terrain === 'hills') {
                geometry = new THREE.SphereGeometry(baseSize, 8, 8, 0, Math.PI * 2, 0, Math.PI / 2);
                yOffset = 0;
            } else if (hex.terrain === 'water') {
                geometry = new THREE.CylinderGeometry(baseSize, baseSize, 0.1, 6);
                yOffset = -0.05;
            } else {
                geometry = new THREE.CylinderGeometry(baseSize, baseSize, 0.2, 6);
                yOffset = 0;
            }
            this.geometryCache.set(cacheKey, geometry!);
        }

        // Set yOffset based on terrain (independent of cache)
        if (hex.terrain === 'mountains') yOffset = baseSize;
        else if (hex.terrain === 'water') yOffset = -0.05;
        else yOffset = 0;

        // Use Shader Material for all terrain types (including water fallback)
        if (hex.terrain === 'water') {
            material = this.createWaterMaterial();
        } else {
            material = this.shaderManager.getMaterial(hex.terrain);
        }

        const mesh = new THREE.Mesh(geometry!, material);
        mesh.position.y = yOffset;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);

        // Add extras (Trees for Forest)
        if (hex.terrain === 'forest') {
            this.addTreesToGroup(group, baseSize, scale);
        }

        // Add Site Mesh if present
        if (hex.site) {
            this.addSiteMesh(group, hex.site, baseSize, scale);
        }

        return group;
    }

    createWaterMaterial(): THREE.ShaderMaterial {
        const waterMat = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uColor: { value: new THREE.Color(0x3498db) }
            },
            vertexShader: `
                uniform float uTime;
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    vec3 pos = position;
                    pos.y += sin(pos.x * 10.0 + uTime * 2.0) * 0.02;
                    pos.y += cos(pos.z * 10.0 + uTime * 1.5) * 0.02;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 uColor;
                varying vec2 vUv;
                void main() {
                    float alpha = 0.7 + sin(vUv.x * 20.0) * 0.1;
                    gl_FragColor = vec4(uColor, alpha);
                }
            `,
            transparent: true
        });
        this.waterMaterials.push(waterMat);
        return waterMat;
    }

    addSiteMesh(group: THREE.Group, site: any, baseSize: number, scale: number): void {
        const siteType = site.type || site.getName?.().toLowerCase() || 'unknown';
        const s = scale * 20; // Normalized scale

        let siteMesh: THREE.Group | THREE.Mesh;

        switch (siteType) {
            case 'village':
            case 'dorf':
                siteMesh = this.createVillageMesh(s);
                break;
            case 'monastery':
            case 'kloster':
                siteMesh = this.createMonasteryMesh(s);
                break;
            case 'magetower':
            case 'magierturm':
                siteMesh = this.createMageTowerMesh(s);
                break;
            case 'keep':
            case 'festung':
                siteMesh = this.createKeepMesh(s);
                break;
            case 'mine':
                siteMesh = this.createMineMesh(s);
                break;
            case 'portal':
                siteMesh = this.createPortalMesh(s);
                break;
            default:
                // Generic marker
                const markerGeo = new THREE.BoxGeometry(0.2 * s, 0.5 * s, 0.2 * s);
                const markerMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
                siteMesh = new THREE.Mesh(markerGeo, markerMat);
                siteMesh.position.y = 0.25 * s;
        }

        group.add(siteMesh);
    }

    createVillageMesh(s: number): THREE.Group {
        const village = new THREE.Group();
        const hutMat = new THREE.MeshStandardMaterial({ color: 0xd2b48c }); // Tan
        const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b4513 }); // Brown

        for (let i = 0; i < 3; i++) {
            const angle = (i / 3) * Math.PI * 2;
            const x = Math.cos(angle) * 0.2 * s;
            const z = Math.sin(angle) * 0.2 * s;

            const hut = new THREE.Mesh(new THREE.BoxGeometry(0.15 * s, 0.15 * s, 0.15 * s), hutMat);
            hut.position.set(x, 0.075 * s, z);
            hut.castShadow = true;

            const roof = new THREE.Mesh(new THREE.ConeGeometry(0.12 * s, 0.1 * s, 4), roofMat);
            roof.position.set(x, 0.2 * s, z);
            roof.castShadow = true;

            village.add(hut);
            village.add(roof);
        }
        return village;
    }

    createMonasteryMesh(s: number): THREE.Group {
        const monastery = new THREE.Group();
        const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe8e8e8 });

        // Main building
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.3 * s, 0.25 * s, 0.2 * s), stoneMat);
        body.position.y = 0.125 * s;
        body.castShadow = true;
        monastery.add(body);

        // Spire
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.08 * s, 0.4 * s, 8), stoneMat);
        spire.position.y = 0.45 * s;
        spire.castShadow = true;
        monastery.add(spire);

        return monastery;
    }

    createMageTowerMesh(s: number): THREE.Group {
        const tower = new THREE.Group();
        const towerMat = new THREE.MeshStandardMaterial({ color: 0x4a0080, emissive: 0x1a0030 }); // Purple with glow

        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.15 * s, 0.5 * s, 8), towerMat);
        body.position.y = 0.25 * s;
        body.castShadow = true;
        tower.add(body);

        const top = new THREE.Mesh(new THREE.SphereGeometry(0.08 * s, 16, 16), new THREE.MeshStandardMaterial({ color: 0x00ffff, emissive: 0x00aaaa }));
        top.position.y = 0.55 * s;
        tower.add(top);

        return tower;
    }

    createKeepMesh(s: number): THREE.Group {
        const keep = new THREE.Group();
        const stoneMat = new THREE.MeshStandardMaterial({ color: 0x696969 });

        // Main structure
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.35 * s, 0.3 * s, 0.35 * s), stoneMat);
        body.position.y = 0.15 * s;
        body.castShadow = true;
        keep.add(body);

        // Corner towers
        const towerGeo = new THREE.CylinderGeometry(0.06 * s, 0.06 * s, 0.4 * s, 8);
        const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
        corners.forEach(([dx, dz]) => {
            const t = new THREE.Mesh(towerGeo, stoneMat);
            t.position.set(dx * 0.15 * s, 0.2 * s, dz * 0.15 * s);
            t.castShadow = true;
            keep.add(t);
        });

        return keep;
    }

    createMineMesh(s: number): THREE.Group {
        const mine = new THREE.Group();
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x5d4037 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });

        // Entrance
        const entrance = new THREE.Mesh(new THREE.BoxGeometry(0.2 * s, 0.15 * s, 0.1 * s), darkMat);
        entrance.position.set(0, 0.075 * s, 0);
        mine.add(entrance);

        // Support beams
        const beamGeo = new THREE.CylinderGeometry(0.02 * s, 0.02 * s, 0.25 * s, 4);
        const beam1 = new THREE.Mesh(beamGeo, woodMat);
        beam1.position.set(-0.1 * s, 0.125 * s, 0.05 * s);
        beam1.castShadow = true;
        mine.add(beam1);

        const beam2 = new THREE.Mesh(beamGeo, woodMat);
        beam2.position.set(0.1 * s, 0.125 * s, 0.05 * s);
        beam2.castShadow = true;
        mine.add(beam2);

        return mine;
    }

    createPortalMesh(s: number): THREE.Group {
        const portal = new THREE.Group();
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
        const glowMat = new THREE.MeshStandardMaterial({ color: 0x00ff88, emissive: 0x00ff88, emissiveIntensity: 2 });

        // Arch frame
        const arch = new THREE.Mesh(new THREE.TorusGeometry(0.2 * s, 0.03 * s, 8, 16, Math.PI), frameMat);
        arch.rotation.x = Math.PI / 2;
        arch.position.y = 0.2 * s;
        arch.castShadow = true;
        portal.add(arch);

        // Glowing center
        const glow = new THREE.Mesh(new THREE.CircleGeometry(0.15 * s, 16), glowMat);
        glow.rotation.x = -Math.PI / 2;
        glow.position.y = 0.1 * s;
        portal.add(glow);

        return portal;
    }

    animateHeroToPosition(to: { q: number, r: number }): void {
        if (!this.game.hexGrid) {
            // Fallback: just re-render if hero mesh not available
            this.renderMap();
            this.centerCameraOnHero();
            this.heroState = 'move';
            return;
        }

        const grid = this.game.hexGrid;
        const pixel = grid.axialToPixelOffset(to.q, to.r);
        const scale = 0.02;

        // Update hero state for animation
        this.heroState = 'move';
    }

    addTreesToGroup(group: THREE.Group, baseSize: number, scale: number): void {
        const treeColor = 0x0f5132; // Dark green
        const trunkColor = 0x5d4037; // Brown

        // Add 3-5 random trees
        const treeCount = 3 + Math.floor(Math.random() * 3);

        for (let i = 0; i < treeCount; i++) {
            // Random position within hex radius
            const r = (Math.random() * baseSize * 0.6); // slight padding from edge
            const theta = Math.random() * Math.PI * 2;
            const x = r * Math.cos(theta);
            const z = r * Math.sin(theta);

            // Trunk
            const trunkGeo = new THREE.CylinderGeometry(0.05 * scale * 20, 0.05 * scale * 20, 0.3 * scale * 20, 4);
            const trunkMat = new THREE.MeshStandardMaterial({ color: trunkColor });
            const trunk = new THREE.Mesh(trunkGeo, trunkMat);
            trunk.position.set(x, 0.15 * scale * 20, z); // scale * 20 is approx correction for raw values

            // Leaves (Cone)
            const leavesGeo = new THREE.ConeGeometry(0.15 * scale * 20, 0.4 * scale * 20, 4);
            const leavesMat = new THREE.MeshStandardMaterial({ color: treeColor });
            const leaves = new THREE.Mesh(leavesGeo, leavesMat);
            leaves.position.set(x, 0.5 * scale * 20, z);

            trunk.castShadow = true;
            leaves.castShadow = true;

            group.add(trunk);
            group.add(leaves);
        }
    }

    renderHero(): void {
        if (!this.game.hero || !this.scene || !this.game.hexGrid || !this.spriteAnimation) return;

        const pos = this.game.hero.position;
        const grid = this.game.hexGrid;
        const pixel = grid.axialToPixelOffset(pos.q, pos.r);
        const scale = 0.02;
        const worldX = pixel.x * scale;
        const worldZ = pixel.y * scale;

        // Create or update hero sprite
        if (!this.spriteAnimation.getInstance(this.heroSpriteId)) {
            this.spriteAnimation.createInstance(
                this.heroSpriteId,
                'hero',
                'spawn', // Start with spawn animation
                {
                    position: new THREE.Vector3(worldX, 0.5, worldZ),
                    scale: new THREE.Vector3(2 * scale * 20, 2 * scale * 20, 1),
                    speed: 1.0,
                }
            );
            // After spawn, transition to idle
            if (this.heroAnimTimeout) clearTimeout(this.heroAnimTimeout);
            this.heroAnimTimeout = setTimeout(() => {
                if (this.spriteAnimation) {
                    this.spriteAnimation.playAnimation(this.heroSpriteId, 'idle');
                }
            }, 800);
        } else {
            // Update position
            this.spriteAnimation.setInstancePosition(this.heroSpriteId, new THREE.Vector3(worldX, 0.5, worldZ));
            // Play appropriate animation based on state
            this.updateHeroAnimation();
        }

        // Procedural fallback model: the sprite atlases (assets/sprites/*.png)
        // are not shipped, so createInstance() always fails and the 3D hero
        // was invisible. Show a primitive knight token whenever no sprite
        // instance exists; hide it automatically if an atlas ever loads.
        if (!this.heroToken) {
            this.heroToken = this.createHeroTokenMesh();
            this.scene!.add(this.heroToken);
        }
        this.heroToken.position.set(worldX, 0.1, worldZ);
        this.heroToken.visible = !this.spriteAnimation.getInstance(this.heroSpriteId);
    }

    private updateHeroAnimation(): void {
        if (!this.spriteAnimation) return;

        const instance = this.spriteAnimation.getInstance(this.heroSpriteId);
        if (!instance) return;

        const currentAnim = instance.currentAnimation;

        switch (this.heroState) {
            case 'move':
                if (currentAnim !== 'move') {
                    this.spriteAnimation.playAnimation(this.heroSpriteId, 'move');
                }
                break;
            case 'attack':
                if (currentAnim !== 'attack') {
                    this.spriteAnimation.playAnimation(this.heroSpriteId, 'attack');
                    // Return to idle after attack
                    setTimeout(() => {
                        if (this.spriteAnimation && this.heroState !== 'attack') {
                            this.spriteAnimation.playAnimation(this.heroSpriteId, this.heroState === 'move' ? 'move' : 'idle');
                        }
                    }, 600);
                }
                break;
            case 'cast':
                if (currentAnim !== 'cast') {
                    this.spriteAnimation.playAnimation(this.heroSpriteId, 'cast');
                    setTimeout(() => {
                        if (this.spriteAnimation && this.heroState !== 'cast') {
                            this.spriteAnimation.playAnimation(this.heroSpriteId, this.heroState === 'move' ? 'move' : 'idle');
                        }
                    }, 700);
                }
                break;
            case 'hurt':
                if (currentAnim !== 'hurt') {
                    this.spriteAnimation.playAnimation(this.heroSpriteId, 'hurt');
                    setTimeout(() => {
                        if (this.spriteAnimation) {
                            this.spriteAnimation.playAnimation(this.heroSpriteId, this.heroState === 'move' ? 'move' : 'idle');
                        }
                    }, 300);
                }
                break;
            case 'death':
                if (currentAnim !== 'death') {
                    this.spriteAnimation.playAnimation(this.heroSpriteId, 'death');
                }
                break;
            default: // idle
                if (currentAnim !== 'idle' && currentAnim !== 'spawn') {
                    this.spriteAnimation.playAnimation(this.heroSpriteId, 'idle');
                }
        }
    }

    renderVolkare(): void {
        if (!this.game.volkare || !this.game.volkare.isActive || !this.game.volkare.position || !this.scene || !this.game.hexGrid) return;

        const volkareName = 'volkare-token';
        const existing = this.scene.getObjectByName(volkareName);
        if (existing) this.scene.remove(existing);

        const pos = this.game.volkare.position;
        // Don't float the token in the void before its hex is explored:
        // Volkare starts off-grid relative to the revealed map.
        if (!this.game.hexGrid.getHex?.(pos.q, pos.r)) return;
        const grid = this.game.hexGrid;
        const pixel = grid.axialToPixelOffset(pos.q, pos.r);
        const scale = 0.02;

        const group = new THREE.Group();
        group.name = volkareName;

        // Dark/Red Theme
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x800000, roughness: 0.5 }); // Dark Red

        // Spiky Base
        const baseGeo = new THREE.CylinderGeometry(0.6 * scale * 20, 0.7 * scale * 20, 0.2 * scale * 20, 6);
        const base = new THREE.Mesh(baseGeo, darkMat);
        base.position.y = 0.1 * scale * 20;
        base.castShadow = true;
        group.add(base);

        // Tower Body
        const bodyGeo = new THREE.BoxGeometry(0.4 * scale * 20, 1.0 * scale * 20, 0.4 * scale * 20);
        const body = new THREE.Mesh(bodyGeo, darkMat);
        body.position.y = 0.7 * scale * 20;
        body.castShadow = true;
        group.add(body);

        // Spikes on top
        const spikeGeo = new THREE.ConeGeometry(0.15 * scale * 20, 0.5 * scale * 20, 4);
        const spike1 = new THREE.Mesh(spikeGeo, darkMat);
        spike1.position.set(0.15 * scale * 20, 1.3 * scale * 20, 0.15 * scale * 20);
        group.add(spike1);

        const spike2 = new THREE.Mesh(spikeGeo, darkMat);
        spike2.position.set(-0.15 * scale * 20, 1.3 * scale * 20, -0.15 * scale * 20);
        group.add(spike2);

        group.position.set(pixel.x * scale, 0, pixel.y * scale);

        // Add Floating Label if needed, or simply unique look
        this.scene.add(group);
    }

    private tokenPart(parent: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        parent.add(mesh);
        return mesh;
    }

    /** Procedural hero miniature (fallback while sprite atlases are unavailable). */
    createHeroTokenMesh(): THREE.Group {
        const group = new THREE.Group();
        group.name = 'hero-token';

        const goldMat = new THREE.MeshStandardMaterial({ color: 0x8a6d1f, roughness: 0.45, metalness: 0.55 });
        const blueMat = new THREE.MeshStandardMaterial({ color: 0x2456a6, roughness: 0.65 });
        const steelMat = new THREE.MeshStandardMaterial({ color: 0xb8c4d4, roughness: 0.35, metalness: 0.75 });
        const skinMat = new THREE.MeshStandardMaterial({ color: 0xe8c39e, roughness: 0.7 });
        const plumeMat = new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.6 });

        // Plinth
        this.tokenPart(group, new THREE.CylinderGeometry(0.30, 0.37, 0.10, 6), goldMat, 0, 0.05, 0);
        // Body (tunic) + chest plate facing the default camera (+Z)
        this.tokenPart(group, new THREE.CylinderGeometry(0.16, 0.25, 0.55, 8), blueMat, 0, 0.37, 0);
        this.tokenPart(group, new THREE.BoxGeometry(0.36, 0.30, 0.10), steelMat, 0, 0.46, 0.17);
        // Head + helm + plume
        this.tokenPart(group, new THREE.SphereGeometry(0.16, 12, 10), skinMat, 0, 0.78, 0);
        this.tokenPart(group, new THREE.ConeGeometry(0.20, 0.24, 8), steelMat, 0, 0.96, 0);
        const plume = this.tokenPart(group, new THREE.ConeGeometry(0.07, 0.30, 6), plumeMat, 0, 1.12, -0.05);
        plume.rotation.x = -0.45;
        // Sword arm side (+X): blade + guard
        const blade = this.tokenPart(group, new THREE.BoxGeometry(0.05, 0.52, 0.02), steelMat, 0.30, 0.48, 0.05);
        blade.rotation.z = -0.25;
        this.tokenPart(group, new THREE.BoxGeometry(0.18, 0.04, 0.05), goldMat, 0.25, 0.27, 0.05);
        // Shield on the other arm (-X)
        this.tokenPart(group, new THREE.BoxGeometry(0.06, 0.34, 0.26), goldMat, -0.27, 0.42, 0.08);

        group.scale.setScalar(0.75);
        return group;
    }

    /** Procedural enemy miniature; silhouette differs per enemy kind. */
    createEnemyTokenMesh(enemy: any): THREE.Group {
        const group = new THREE.Group();
        const kindText = `${enemy?.type || ''} ${enemy?.name || ''} ${enemy?.kind || ''} ${enemy?.category || ''}`.toLowerCase();
        const isDragon = kindText.includes('dragon');
        const isPhantom = kindText.includes('phantom') || kindText.includes('ghost') || kindText.includes('specter');
        const isGuardian = kindText.includes('guardian') || kindText.includes('golem');

        const baseMat = new THREE.MeshStandardMaterial({ color: 0x4a1710, roughness: 0.8 });
        this.tokenPart(group, new THREE.CylinderGeometry(0.30, 0.38, 0.10, 6), baseMat, 0, 0.05, 0);

        if (isPhantom) {
            const ghostMat = new THREE.MeshStandardMaterial({ color: 0x8e6cc8, roughness: 0.9, transparent: true, opacity: 0.78, emissive: 0x2a1454 });
            this.tokenPart(group, new THREE.ConeGeometry(0.26, 0.62, 8), ghostMat, 0, 0.41, 0);
            this.tokenPart(group, new THREE.SphereGeometry(0.20, 12, 10), ghostMat, 0, 0.78, 0);
            const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xff3355, emissiveIntensity: 1.4 });
            this.tokenPart(group, new THREE.SphereGeometry(0.035, 8, 8), eyeMat, -0.08, 0.80, 0.17);
            this.tokenPart(group, new THREE.SphereGeometry(0.035, 8, 8), eyeMat, 0.08, 0.80, 0.17);
        } else if (isDragon) {
            const scaleMat = new THREE.MeshStandardMaterial({ color: 0x5b2a86, roughness: 0.55 });
            const bellyMat = new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.6 });
            const wingMat = new THREE.MeshStandardMaterial({ color: 0x7b3fb0, roughness: 0.7, side: THREE.DoubleSide });
            this.tokenPart(group, new THREE.CylinderGeometry(0.17, 0.28, 0.55, 8), scaleMat, 0, 0.37, 0);
            this.tokenPart(group, new THREE.BoxGeometry(0.24, 0.34, 0.08), bellyMat, 0, 0.40, 0.18);
            this.tokenPart(group, new THREE.SphereGeometry(0.17, 12, 10), scaleMat, 0, 0.76, 0.04);
            const hornGeo = new THREE.ConeGeometry(0.05, 0.20, 6);
            const hornL = this.tokenPart(group, hornGeo, bellyMat, -0.12, 0.94, 0); hornL.rotation.z = 0.5;
            const hornR = this.tokenPart(group, hornGeo, bellyMat, 0.12, 0.94, 0); hornR.rotation.z = -0.5;
            const wingGeo = new THREE.ConeGeometry(0.16, 0.62, 4);
            const wingL = this.tokenPart(group, wingGeo, wingMat, -0.38, 0.62, -0.08); wingL.rotation.z = 1.15; wingL.scale.z = 0.25;
            const wingR = this.tokenPart(group, wingGeo, wingMat, 0.38, 0.62, -0.08); wingR.rotation.z = -1.15; wingR.scale.z = 0.25;
            const tail = this.tokenPart(group, new THREE.ConeGeometry(0.09, 0.45, 6), scaleMat, 0, 0.22, -0.30);
            tail.rotation.x = Math.PI / 2.4;
        } else if (isGuardian) {
            const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7d7d84, roughness: 0.95 });
            const trimMat = new THREE.MeshStandardMaterial({ color: 0x3f8f7a, roughness: 0.5, emissive: 0x0d3d33 });
            this.tokenPart(group, new THREE.BoxGeometry(0.42, 0.55, 0.32), stoneMat, 0, 0.37, 0);
            this.tokenPart(group, new THREE.BoxGeometry(0.30, 0.28, 0.30), stoneMat, 0, 0.78, 0);
            this.tokenPart(group, new THREE.BoxGeometry(0.14, 0.42, 0.14), stoneMat, -0.30, 0.42, 0);
            this.tokenPart(group, new THREE.BoxGeometry(0.14, 0.42, 0.14), stoneMat, 0.30, 0.42, 0);
            this.tokenPart(group, new THREE.BoxGeometry(0.20, 0.06, 0.06), trimMat, 0, 0.82, 0.16);
        } else {
            // Orc / brute (default): bulky body, horned head, shoulder spikes
            const bodyMat = new THREE.MeshStandardMaterial({ color: 0x7a3b26, roughness: 0.75 });
            const darkMat = new THREE.MeshStandardMaterial({ color: 0x2e1c14, roughness: 0.85 });
            const hornMat = new THREE.MeshStandardMaterial({ color: 0xd8cdb4, roughness: 0.6 });
            this.tokenPart(group, new THREE.CylinderGeometry(0.20, 0.30, 0.52, 8), bodyMat, 0, 0.36, 0);
            this.tokenPart(group, new THREE.SphereGeometry(0.17, 12, 10), bodyMat, 0, 0.74, 0);
            const hornGeo = new THREE.ConeGeometry(0.05, 0.22, 6);
            const hornL = this.tokenPart(group, hornGeo, hornMat, -0.15, 0.90, 0); hornL.rotation.z = 0.65;
            const hornR = this.tokenPart(group, hornGeo, hornMat, 0.15, 0.90, 0); hornR.rotation.z = -0.65;
            this.tokenPart(group, new THREE.SphereGeometry(0.11, 10, 8), darkMat, -0.26, 0.58, 0);
            this.tokenPart(group, new THREE.SphereGeometry(0.11, 10, 8), darkMat, 0.26, 0.58, 0);
            const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffaa00, emissiveIntensity: 1.2 });
            this.tokenPart(group, new THREE.SphereGeometry(0.032, 8, 8), eyeMat, -0.07, 0.76, 0.15);
            this.tokenPart(group, new THREE.SphereGeometry(0.032, 8, 8), eyeMat, 0.07, 0.76, 0.15);
        }

        group.scale.setScalar(0.8);
        return group;
    }

    /**
     * Sync enemy miniatures with game.enemies. Enemies were previously
     * never rendered in 3D at all (sprite instances were registered for
     * the hero only), so this creates/updates/removes tokens per render.
     */
    renderEnemies(): void {
        if (!this.scene || !this.game.hexGrid) return;
        const grid = this.game.hexGrid;
        const scale = 0.02;
        const seen = new Set<string>();

        (this.game.enemies || []).forEach((enemy: any, index: number) => {
            if (!enemy?.position || (typeof enemy.isDefeated === 'function' && enemy.isDefeated())) return;
            const id = String(enemy.id ?? enemy.name ?? index);
            seen.add(id);
            let token = this.enemyTokens.get(id);
            if (!token) {
                token = this.createEnemyTokenMesh(enemy);
                token.name = `enemy-token-${id}`;
                this.enemyTokens.set(id, token);
                this.scene!.add(token);
            }
            const pixel = grid.axialToPixelOffset(enemy.position.q, enemy.position.r);
            token.position.set(pixel.x * scale, 0.1, pixel.y * scale);
        });

        for (const [id, token] of [...this.enemyTokens]) {
            if (!seen.has(id)) {
                this.scene.remove(token);
                this.enemyTokens.delete(id);
            }
        }
    }

    updateLighting(): void {
        if (!this.scene) return;

        // Use DynamicLightingManager for full time of day data
        if (this.dynamicLighting) {
            const tod = this.dynamicLighting.getTimeOfDay();
            this.shaderManager.setTimeOfDayFull(tod);

            // Sync scene background & fog from dynamic lighting
            this.scene.background = tod.skyColor;
            if (this.scene.fog) this.scene.fog.color.copy(tod.fogColor);
        } else {
            // Fallback to legacy timeManager
            const isNight = this.game.timeManager ? this.game.timeManager.isNight() : false;
            this.shaderManager.setTimeOfDay(isNight);

            const ambientLight = this.scene.children.find(c => c instanceof THREE.AmbientLight) as THREE.AmbientLight;
            const dirLight = this.scene.children.find(c => c instanceof THREE.DirectionalLight) as THREE.DirectionalLight;

            if (isNight) {
                if (ambientLight) { ambientLight.color.setHex(0x1a2b3c); ambientLight.intensity = 0.4; }
                if (dirLight) { dirLight.color.setHex(0xaaccff); dirLight.intensity = 0.5; dirLight.position.set(-10, 20, -5); }
                this.scene.background = new THREE.Color(0x050510);
                if (this.scene.fog) this.scene.fog.color.setHex(0x050510);
            } else {
                if (ambientLight) { ambientLight.color.setHex(0xffffff); ambientLight.intensity = 0.6; }
                if (dirLight) { dirLight.color.setHex(0xfffee0); dirLight.intensity = 0.9; dirLight.position.set(10, 20, 10); }
                this.scene.background = new THREE.Color(0x87CEEB);
                if (this.scene.fog) this.scene.fog.color.setHex(0x87CEEB);
            }
        }
    }

    centerCameraOnHero(): void {
        if (!this.game.hero || !this.camera || !this.controls) return;

        const pos = this.game.hero.position;
        const grid = this.game.hexGrid;
        const pixel = grid.axialToPixelOffset(pos.q, pos.r);
        const scale = 0.02;

        const targetX = pixel.x * scale;
        const targetZ = pixel.y * scale;

        this.controls.target.set(targetX, 0, targetZ);
        // Frame the camera once, close to the hero. Previously the camera
        // stayed at its init position (0,10,10) which is ~14 units away,
        // so the starting hexes rendered as a tiny cluster in a void.
        if (!this.cameraFramed && this.camera) {
            this.camera.position.set(targetX, 4.2, targetZ + 4.2);
            this.cameraFramed = true;
        }
        // Don't jump camera position on later calls, just target
        this.controls.update();
    }

    toggle(): boolean {
        this.enabled = !this.enabled;
        if (this.container) {
            this.container.style.display = this.enabled ? 'block' : 'none';
        }

        if (this.enabled) {
            this.onWindowResize(); // Ensure correct size on show
            this.renderMap(); // Force re-render on enable
            this.animate();
        } else {
            if (this.animationId) {
                cancelAnimationFrame(this.animationId);
                this.animationId = null;
            }
        }
        return this.enabled;
    }

    update(): void {
        if (this.enabled) {
            this.renderMap();
        }
    }

    animate(): void {
        if (!this.enabled) return;

        this.animationId = requestAnimationFrame(this.boundAnimate);

        const delta = this.clock.getDelta();
        const elapsed = this.clock.getElapsedTime();

        // Update shader manager
        this.shaderManager.update(delta);

        // Update water shader uniforms
        this.waterMaterials.forEach(mat => {
            mat.uniforms.uTime.value = elapsed;
        });

        if (this.controls) this.controls.update();

        this.handleHoverInteraction(); // Update hover effects

        // Update particle system
        this.camera!.getWorldPosition(this.cameraPos);
        if (this.particleSystem) {
            this.particleSystem.update(delta, this.cameraPos);
        }

        // Update sprite animation system
        if (this.spriteAnimation) {
            this.spriteAnimation.update(delta);
        }

        // Update dynamic lighting system
        if (this.dynamicLighting) {
            this.dynamicLighting.update(delta);
        }

        // Render via Post-Processing or directly
        if (this.postProcessing && this.enabled) {
            this.postProcessing.render();
        } else if (this.renderer && this.scene && this.camera) {
            this.renderer.render(this.scene, this.camera);
        }
    }

    onWindowResize(): void {
        if (!this.camera || !this.renderer || !this.container) return;

        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);

        // Resize post-processing
        if (this.postProcessing) {
            this.postProcessing.resize(width, height);
        }

        // Resize dynamic lighting
        if (this.dynamicLighting) {
            this.dynamicLighting.resize(width, height);
        }
    }

    destroy(): void {
        this.enabled = false;
        if (this.animationId) cancelAnimationFrame(this.animationId);
        window.removeEventListener('resize', this.onWindowResize.bind(this));

        this.listeners.forEach(cleanup => cleanup());
        this.listeners = [];

        // Dispose post-processing
        if (this.postProcessing) {
            this.postProcessing.dispose();
            this.postProcessing = null;
        }

        // Dispose shader manager
        this.shaderManager.dispose();

        // Dispose particle system
        if (this.particleSystem) {
            this.particleSystem.dispose();
            this.particleSystem = null;
        }

        // Dispose sprite animation system
        if (this.spriteAnimation) {
            this.spriteAnimation.dispose();
            this.spriteAnimation = null;
        }

        // Dispose dynamic lighting system
        if (this.dynamicLighting) {
            this.dynamicLighting.dispose();
            this.dynamicLighting = null;
        }

        if (this.container) {
            this.container.innerHTML = '';
            this.container.style.display = 'none';
        }
    }
}
