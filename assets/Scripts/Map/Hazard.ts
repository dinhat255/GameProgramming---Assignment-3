import {
  _decorator,
  Component,
  Collider2D,
  Contact2DType,
  PhysicsSystem2D,
  director,
} from "cc";
import { PlayerController } from "../Player/PlayerController";

const { ccclass, property } = _decorator;

@ccclass("Hazard")
export class Hazard extends Component {
  onLoad() {
    // Ensure physics system is enabled
    PhysicsSystem2D.instance.enable = true;

    const col = this.getComponent(Collider2D);
    if (col) {
      col.on(Contact2DType.BEGIN_CONTACT, this.onContact, this);
    }
  }

  onContact(selfCollider: Collider2D, otherCollider: Collider2D) {
    // Check if the other object is the Player
    const playerController = otherCollider.getComponent(PlayerController);
    if (playerController) {
      this.killPlayer(playerController);
    }
  }

  killPlayer(player: PlayerController) {
    player.die();
  }
}
