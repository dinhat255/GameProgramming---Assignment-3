import {
  _decorator,
  Component,
  Animation,
  AnimationClip,
  Node,
  Collider2D,
  Contact2DType,
  IPhysics2DContact,
  RigidBody2D,
  Vec2,
} from "cc";
import { PlayerController } from "../Player/PlayerController";

const { ccclass, property } = _decorator;

@ccclass("BossController")
export class BossController extends Component {
  @property({ tooltip: "Tốc độ di chuyển sang trái" })
  moveSpeed: number = 4;

  @property({ tooltip: "Đợi bao nhiêu giây rồi mới bắt đầu đi" })
  moveDelay: number = 2;

  @property({ tooltip: "Tên animation đi bộ" })
  walkAnimName: string = "Boss1Walk";

  @property({ tooltip: "Tên animation chết" })
  dieAnimName: string = "Boss1Die";

  @property({
    type: AnimationClip,
    tooltip: "Kéo trực tiếp Boss1Walk.anim vào đây để chắc chắn play đúng",
  })
  walkClip: AnimationClip | null = null;

  @property({
    type: AnimationClip,
    tooltip: "Kéo trực tiếp Boss1Die.anim vào đây để chắc chắn play đúng",
  })
  dieClip: AnimationClip | null = null;

  @property({
    type: Node,
    tooltip: "Node chứa Animation (để trống nếu nằm trên Boss1)",
  })
  animationNode: Node | null = null;

  private _rb: RigidBody2D | null = null;
  private _anim: Animation | null = null;
  private _colliders: Collider2D[] = [];
  private _canMove: boolean = false;
  private _isDead: boolean = false;

  onLoad(): void {
    this._rb = this.getComponent(RigidBody2D);
    this._anim = this.resolveAnimationComponent();
    this._colliders = this.node.getComponentsInChildren(Collider2D);

    if (this._rb) {
      this._rb.enabledContactListener = true;
    }

    for (const col of this._colliders) {
      col.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
    }

    if (!this._rb) {
      console.warn("[BossController] Boss cần RigidBody2D để rơi khi gặp vực.");
    }

    if (this._colliders.length === 0) {
      console.warn(
        "[BossController] Boss chưa có Collider2D trên node hoặc node con.",
      );
    }
  }

  start(): void {
    // Chờ 2s (hoặc giá trị moveDelay) rồi mới di chuyển.
    this.scheduleOnce(() => {
      this._canMove = true;
      this.playWalkAnim();
    }, this.moveDelay);
  }

  onDestroy(): void {
    for (const col of this._colliders) {
      col.off(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
    }
  }

  update(dt: number): void {
    if (this._isDead) {
      return;
    }

    if (!this._canMove) {
      if (this._rb) {
        // Giữ y-velocity để gravity hoạt động bình thường.
        const v = this._rb.linearVelocity;
        this._rb.linearVelocity = new Vec2(0, v.y);
      }
      return;
    }

    if (this._rb) {
      // Di chuyển như player: chỉ set tốc độ ngang, giữ nguyên tốc độ dọc.
      const v = this._rb.linearVelocity;
      this._rb.linearVelocity = new Vec2(-Math.abs(this.moveSpeed), v.y);
    } else {
      // Fallback nếu thiếu rigidbody (không khuyến nghị vì sẽ không rơi vật lý chuẩn).
      this.node.setPosition(
        this.node.position.x - Math.abs(this.moveSpeed) * dt,
        this.node.position.y,
        this.node.position.z,
      );
    }
  }

  private playWalkAnim(): void {
    if (!this._anim) {
      console.warn("[BossController] Chưa có Animation component trên Boss.");
      return;
    }

    // Cách ổn định nhất sau khi reload scene: dùng clip được kéo trực tiếp trong Inspector.
    if (this.walkClip) {
      if (!this._anim.clips.some((c) => c.name === this.walkClip!.name)) {
        this._anim.addClip(this.walkClip, this.walkClip.name);
      }
      this._anim.defaultClip = this.walkClip;
      this._anim.play(this.walkClip.name);
      return;
    }

    if (this._anim.clips.length === 0) {
      console.warn("[BossController] Animation component chưa có clip nào.");
      return;
    }

    const targetA = this.walkAnimName.trim().toLowerCase();
    const targetB = `${this.walkAnimName}.anim`.trim().toLowerCase();
    const clip = this._anim.clips.find((c) => {
      const n = c.name.trim().toLowerCase();
      return n === targetA || n === targetB;
    });

    if (clip) {
      this._anim.defaultClip = clip;
      this._anim.play(clip.name);
    } else {
      // Fallback: nếu tên clip không khớp thì play clip đầu tiên để đảm bảo boss có anim chạy.
      this._anim.defaultClip = this._anim.clips[0];
      this._anim.play(this._anim.clips[0].name);
      const names = this._anim.clips.map((c) => c.name).join(", ");
      console.warn(
        `[BossController] Không tìm thấy anim '${this.walkAnimName}'. Đã fallback sang '${this._anim.clips[0].name}'. Clips hiện có: ${names}`,
      );
    }
  }

  private resolveAnimationComponent(): Animation | null {
    // Ưu tiên node được chỉ định rõ trong Inspector.
    if (this.animationNode) {
      const anim = this.animationNode.getComponent(Animation);
      if (anim) {
        return anim;
      }
    }

    // Fallback: nếu chưa chỉ định thì mới lấy Animation trên chính Boss1.
    const selfAnim = this.getComponent(Animation);
    if (selfAnim) {
      return selfAnim;
    }

    const childAnim = this.findAnimationInChildren(this.node);
    return childAnim;
  }

  private findAnimationInChildren(root: Node): Animation | null {
    for (const child of root.children) {
      const anim = child.getComponent(Animation);
      if (anim) {
        return anim;
      }
      const nested = this.findAnimationInChildren(child);
      if (nested) {
        return nested;
      }
    }
    return null;
  }

  private onBeginContact(
    _self: Collider2D,
    other: Collider2D,
    _contact: IPhysics2DContact | null,
  ): void {
    if (this._isDead) {
      return;
    }

    const player = this.findPlayerController(other.node);
    if (player) {
      player.die();
    }
  }

  public killBoss(): void {
    if (this._isDead) {
      return;
    }

    this._isDead = true;
    this._canMove = false;

    if (this._rb) {
      this._rb.linearVelocity = new Vec2(0, this._rb.linearVelocity.y);
      this._rb.enabledContactListener = false;
    }

    for (const col of this._colliders) {
      col.enabled = false;
    }

    const dieDuration = this.playDieAnim();
    this.scheduleOnce(() => {
      if (this.node && this.node.isValid) {
        this.node.destroy();
      }
    }, dieDuration);
  }

  private playDieAnim(): number {
    if (!this._anim) {
      return 0;
    }

    let clipToPlay: AnimationClip | null = null;

    if (this.dieClip) {
      clipToPlay = this.dieClip;
      if (!this._anim.clips.some((c) => c.name === clipToPlay!.name)) {
        this._anim.addClip(clipToPlay, clipToPlay.name);
      }
    } else {
      clipToPlay = this.findClipByName(this.dieAnimName);
    }

    if (!clipToPlay) {
      return 0;
    }

    this._anim.defaultClip = clipToPlay;
    this._anim.play(clipToPlay.name);

    const state = this._anim.getState(clipToPlay.name);
    return state ? state.duration : clipToPlay.duration;
  }

  private findClipByName(name: string): AnimationClip | null {
    if (!this._anim || !name) {
      return null;
    }

    const targetA = name.trim().toLowerCase();
    const targetB = `${name}.anim`.trim().toLowerCase();
    for (const c of this._anim.clips) {
      const n = c.name.trim().toLowerCase();
      if (n === targetA || n === targetB) {
        return c;
      }
    }
    return null;
  }

  private findPlayerController(node: Node | null): PlayerController | null {
    if (!node) {
      return null;
    }

    const self = node.getComponent(PlayerController);
    if (self) {
      return self;
    }

    let p = node.parent;
    while (p) {
      const onParent = p.getComponent(PlayerController);
      if (onParent) {
        return onParent;
      }
      p = p.parent;
    }

    for (const child of node.children) {
      const onChild = this.findPlayerController(child);
      if (onChild) {
        return onChild;
      }
    }

    return null;
  }
}
