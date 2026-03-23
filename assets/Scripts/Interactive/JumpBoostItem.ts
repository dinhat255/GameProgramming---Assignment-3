import { _decorator, Component, Collider2D, Contact2DType, Vec3 } from "cc";
import { PlayerController } from "../Player/PlayerController";
import { JumpBoostManager } from "./JumpBoostManager";

const { ccclass, property } = _decorator;

@ccclass("JumpBoostItem")
export class JumpBoostItem extends Component {
  onLoad() {
    const col = this.getComponent(Collider2D);
    if (col) {
      col.sensor = true;
      col.on(Contact2DType.BEGIN_CONTACT, this.onContact, this);
    }
  }

  onContact(selfCollider: Collider2D, otherCollider: Collider2D) {
    if (otherCollider.getComponent(PlayerController)) {
      this.collect();
    }
  }

  collect() {
    if (JumpBoostManager.instance) {
      JumpBoostManager.instance.collectItem(this.node.worldPosition);
    } else {
      console.warn("JumpBoostManager not found!");
    }

    this.node.destroy();
  }
}
