import {
  _decorator,
  Component,
  Node,
  Collider2D,
  Contact2DType,
  Prefab,
  instantiate,
  RigidBody2D,
  Vec2,
  Vec3,
  IPhysics2DContact,
} from "cc";
import { PlayerController } from "../Player/PlayerController";

const { ccclass, property } = _decorator;

@ccclass("BreakablePot")
export class BreakablePot extends Component {
  @property(Prefab)
  breakEffect: Prefab | null = null; // Hiệu ứng vỡ (Particle)

  @property(Prefab)
  itemDrop: Prefab | null = null; // Vật phẩm rơi ra (JumpBoostItem)

  @property
  bounceForce: number = 10; // Lực nảy lên khi dẫm vỡ

  onLoad() {
    const col = this.getComponent(Collider2D);
    if (col) {
      col.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
    }
  }

  onBeginContact(
    selfCollider: Collider2D,
    otherCollider: Collider2D,
    contact: IPhysics2DContact | null,
  ) {
    let player = otherCollider.getComponent(PlayerController);

    // Tìm component PlayerController trên các node cha nếu không tìm thấy trên node hiện tại
    if (!player) {
      let current = otherCollider.node;
      while (current && !player) {
        player = current.getComponent(PlayerController);
        current = current.parent!;
      }
    }

    if (!player || !contact) return;

    // Kiểm tra hướng va chạm bằng Normal
    const worldManifold = contact.getWorldManifold();
    const normal = worldManifold.normal;

    // Logic: Normal luôn hướng từ Shape A sang Shape B
    let isStomping = false;

    if (contact.colliderA === selfCollider) {
      // A là Bình, B là Player. Normal hướng từ Bình -> Player (y > 0)
      if (normal.y > 0.3) isStomping = true;
    } else {
      // A là Player, B là Bình. Normal hướng từ Player -> Bình (y < 0)
      if (normal.y < -0.3) isStomping = true;
    }

    if (isStomping) {
      this.breakPot();

      const rb = player.getComponent(RigidBody2D);
      if (rb) {
        // Reset velocity Y để nảy lên
        rb.linearVelocity = new Vec2(rb.linearVelocity.x, this.bounceForce);
      }
    }
  }

  breakPot() {
    // 1. Tạo hiệu ứng vỡ
    if (this.breakEffect) {
      const effect = instantiate(this.breakEffect);
      effect.setParent(this.node.parent);
      effect.setPosition(this.node.position);
    }

    // 2. Ẩn pot và tắt va chạm
    const collider = this.getComponent(Collider2D);
    if (collider) collider.enabled = false;
    this.node.setScale(new Vec3(0, 0, 1));
    const spawnWorldPos = this.node.worldPosition.clone(); // Lưu vị trí thế giới

    // 3. Delay 0.5s rồi rớt item và destroy
    this.scheduleOnce(() => {
      if (this.itemDrop && this.node.parent) {
        const item = instantiate(this.itemDrop);

        // KỸ THUẬT QUAN TRỌNG: Tắt active trước khi set cha/vị trí
        // Giúp ngăn Physics Engine khởi tạo collider tại vị trí mặc định của Prefab
        item.active = false;

        item.setParent(this.node.parent);

        // Đặt vị trí World chính xác nơi cái bình vỡ, lệch trái 120px
        item.setWorldPosition(
          spawnWorldPos.x - 180,
          spawnWorldPos.y,
          spawnWorldPos.z,
        );

        // Bật lại -> Physics Body sẽ được khởi tạo ĐÚNG tại vị trí mới này
        item.active = true;
      }

      // Hủy cái bình hoàn toàn
      this.node.destroy();
    }, 0.5);
  }
}
