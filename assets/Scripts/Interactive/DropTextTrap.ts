import {
  _decorator,
  Component,
  Node,
  Collider2D,
  Contact2DType,
  IPhysics2DContact,
  RigidBody2D,
  ERigidBody2DType,
  Vec2,
} from "cc";
import { BossController } from "../Enemies/BossController";

const { ccclass, property } = _decorator;

@ccclass("DropTextTrap")
export class DropTextTrap extends Component {
  @property({ tooltip: "Tốc độ rơi ban đầu khi nhấn" })
  initialFallSpeed: number = 5;

  private _rb: RigidBody2D | null = null;
  private _col: Collider2D | null = null;
  private _dropped: boolean = false;

  onLoad(): void {
    this._rb = this.getComponent(RigidBody2D);
    this._col = this.getComponent(Collider2D);

    if (this._col) {
      this._col.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
    }

    this.node.on(Node.EventType.TOUCH_END, this.onClickDrop, this);

    // Trước khi nhấn: đứng yên (không rơi)
    if (this._rb) {
      this._rb.type = ERigidBody2DType.Kinematic;
      this._rb.linearVelocity = new Vec2(0, 0);
      this._rb.enabledContactListener = true;
    }
  }

  onDestroy(): void {
    this.node.off(Node.EventType.TOUCH_END, this.onClickDrop, this);
    this._col?.off(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
  }

  private onClickDrop(): void {
    if (this._dropped) {
      return;
    }

    this._dropped = true;

    if (!this._rb) {
      return;
    }

    // Sau khi nhấn: bật vật lý để rơi tự nhiên
    this._rb.type = ERigidBody2DType.Dynamic;
    this._rb.gravityScale = 1;
    this._rb.linearVelocity = new Vec2(0, -Math.abs(this.initialFallSpeed));
  }

  private onBeginContact(
    _self: Collider2D,
    other: Collider2D,
    _contact: IPhysics2DContact | null,
  ): void {
    if (!this._dropped) {
      return;
    }

    const boss = this.findBossController(other.node);
    if (!boss) {
      return;
    }

    boss.killBoss();
    this.node.destroy();
  }

  private findBossController(node: Node | null): BossController | null {
    if (!node) {
      return null;
    }

    const self = node.getComponent(BossController);
    if (self) {
      return self;
    }

    let p = node.parent;
    while (p) {
      const onParent = p.getComponent(BossController);
      if (onParent) {
        return onParent;
      }
      p = p.parent;
    }

    for (const child of node.children) {
      const onChild = this.findBossController(child);
      if (onChild) {
        return onChild;
      }
    }

    return null;
  }
}
