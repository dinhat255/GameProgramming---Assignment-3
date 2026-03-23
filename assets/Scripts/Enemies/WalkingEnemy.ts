import {
  _decorator,
  Component,
  Collider2D,
  Contact2DType,
  PhysicsSystem2D,
  RigidBody2D,
  Vec2,
  Vec3,
  Animation,
  Prefab,
  instantiate,
  IPhysics2DContact,
} from "cc";
import { PlayerController } from "../Player/PlayerController";
import { Hazard } from "../Map/Hazard";

const { ccclass, property } = _decorator;

@ccclass("WalkingEnemy")
export class WalkingEnemy extends Component {
  @property({ tooltip: "Tốc độ di chuyển (Physics Units)" })
  moveSpeed: number = 3;

  @property({ tooltip: "Phạm vi di chuyển (Pixels / World Units)" })
  patrolRange: number = 200;

  @property({ tooltip: "Tên animation khi đi bộ" })
  walkAnimName: string = "walk";

  @property({ tooltip: "Tên animation khi chết" })
  dieAnimName: string = "ImpEnemyDie";

  @property({ type: Prefab, tooltip: "Effect khi chết" })
  dieEffect: Prefab | null = null;

  private _startPos: Vec3 = new Vec3();
  private _direction: number = 1;
  private _anim: Animation | null = null;
  private _rb: RigidBody2D | null = null;
  private _collider: Collider2D | null = null;
  private _stuckTimer: number = 0;

  onLoad() {
    PhysicsSystem2D.instance.enable = true;

    this._rb = this.getComponent(RigidBody2D);
    this._collider = this.getComponent(Collider2D);

    // Kích hoạt contact listener để xử lý va chạm
    if (this._rb) {
      this._rb.enabledContactListener = true;
    }

    // Đăng ký sự kiện va chạm
    if (this._collider) {
      this._collider.on(Contact2DType.BEGIN_CONTACT, this.onContact, this);
    }
  }

  start() {
    this._startPos = this.node.position.clone();
    this._anim = this.getComponent(Animation);

    // Bắt đầu animation nếu có
    if (this._anim && this.walkAnimName) {
      if (this._anim.clips.some((clip) => clip.name === this.walkAnimName)) {
        this._anim.play(this.walkAnimName);
      } else {
        console.warn(
          `WalkingEnemy: Animation '${this.walkAnimName}' not found on node ${this.node.name}`,
        );
      }
    }
  }

  update(dt: number) {
    if (!this._rb) return;

    // Logic di chuyển qua lại
    const currentX = this.node.position.x;
    const startX = this._startPos.x;

    // --- FIX: Kiểm tra nếu bị kẹt (Vận tốc thực tế gần bằng 0 dù đang cố di chuyển) ---
    const currentVelocityX = this._rb.linearVelocity.x;
    // Nếu đang cố di chuyển (moveSpeed > 0)
    if (this.moveSpeed > 0) {
      // Nếu vận tốc thực tế < 0.1 (nghĩa là đang đứng yên hoặc cạ vào tường/hộp)
      if (Math.abs(currentVelocityX) < 0.1) {
        this._stuckTimer += dt;
        if (this._stuckTimer > 0.1) {
          // Nếu bị kẹt quá 0.1s
          this._direction *= -1; // Đảo chiều ngay lập tức
          this._stuckTimer = 0;
        }
      } else {
        this._stuckTimer = 0;
      }
    }
    // ---------------------------------------------------------------------------------

    // Đảo hướng nếu đi quá phạm vi tuần tra
    if (this._direction > 0 && currentX >= startX + this.patrolRange) {
      this._direction = -1;
    } else if (this._direction < 0 && currentX <= startX - this.patrolRange) {
      this._direction = 1;
    }

    // Áp dụng vận tốc
    const velocity = this._rb.linearVelocity;
    this._rb.linearVelocity = new Vec2(
      this._direction * this.moveSpeed,
      velocity.y,
    );

    // Lật hình ảnh theo hướng di chuyển
    const scale = this.node.scale;
    if (this._direction > 0 && scale.x < 0) {
      this.node.setScale(new Vec3(Math.abs(scale.x), scale.y, scale.z));
    } else if (this._direction < 0 && scale.x > 0) {
      this.node.setScale(new Vec3(-Math.abs(scale.x), scale.y, scale.z));
    }
  }

  onContact(
    selfCollider: Collider2D,
    otherCollider: Collider2D,
    contact: IPhysics2DContact | null,
  ) {
    // Nếu va chạm với Player
    const player = otherCollider.getComponent(PlayerController);
    if (player) {
      console.log("Enemy hit player!");
      player.die();
      return;
    }

    // Nếu va chạm với Hazard (chông, bẫy)
    const hazard = otherCollider.getComponent(Hazard);
    if (hazard) {
      console.log("Enemy hit hazard!");
      this.die();
      return;
    }
  }

  die() {
    // 1. Tắt va chạm và physics để xác chết đứng yên/rơi xuống
    if (this._collider) this._collider.enabled = false;
    if (this._rb) this._rb.linearVelocity = new Vec2(0, 0);

    // 2. Chơi animation chết
    let duration = 0.5; // Mặc định nếu ko tìm thấy anim
    if (this._anim) {
      this._anim.play(this.dieAnimName);
      const state = this._anim.getState(this.dieAnimName);
      if (state) {
        duration = state.duration;
      }
    }

    // 3. Sau khi anim xong -> Hiện effect -> Destroy
    this.scheduleOnce(() => {
      if (this.dieEffect) {
        const eff = instantiate(this.dieEffect);
        eff.setParent(this.node.parent);
        eff.setPosition(this.node.position);
      }
      this.node.destroy();
    }, duration);
  }
}
