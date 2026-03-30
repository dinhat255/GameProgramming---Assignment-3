import {
  _decorator,
  Component,
  Collider2D,
  Contact2DType,
  PhysicsSystem2D,
} from "cc";
import { PlayerController } from "../Player/PlayerController";

const { ccclass } = _decorator;

@ccclass("Hazard")
export class Hazard extends Component {
  private _collider: Collider2D | null = null;

  onLoad(): void {
    PhysicsSystem2D.instance.enable = true;

    this._collider = this.getComponent(Collider2D);
    if (this._collider) {
      this._collider.on(Contact2DType.BEGIN_CONTACT, this.onContact, this);
    }
  }

  onDestroy(): void {
    if (this._collider) {
      this._collider.off(Contact2DType.BEGIN_CONTACT, this.onContact, this);
    }
  }

  onContact(_selfCollider: Collider2D, otherCollider: Collider2D): void {
    const playerController = otherCollider.getComponent(PlayerController);
    if (playerController) {
      this.killPlayer(playerController);
    }
  }

  private killPlayer(player: PlayerController): void {
    player.die();
  }
}
