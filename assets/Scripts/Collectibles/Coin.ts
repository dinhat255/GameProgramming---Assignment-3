import {
  _decorator,
  Component,
  Collider2D,
  Contact2DType,
  AudioClip,
} from "cc";
import { CoinManager } from "./CoinManager";
import { PlayerController } from "../Player/PlayerController";
import { AudioManager } from "../Audio/AudioManager";

const { ccclass, property } = _decorator;

@ccclass("Coin")
export class Coin extends Component {
  @property({
    type: AudioClip,
    tooltip: "Kéo file âm thanh Coin vào đây",
  })
  collectSound: AudioClip = null;

  onLoad() {
    const col = this.getComponent(Collider2D);
    if (col) {
      col.sensor = true; // Đảm bảo là sensor để đi xuyên qua
      col.on(Contact2DType.BEGIN_CONTACT, this.onContact, this);
    }
  }

  onContact(selfCollider: Collider2D, otherCollider: Collider2D) {
    // Kiểm tra xem có phải Player chạm vào không
    if (otherCollider.getComponent(PlayerController)) {
      this.collect();
    }
  }

  collect() {
    if (CoinManager.instance) {
      CoinManager.instance.addCoin(1);
    } else {
      console.warn("Chưa có CoinManager trong scene!");
    }

    if (!this.collectSound) {
      console.warn("Coin: Chưa gắn âm thanh collectSound vào Script!");
    }

    if (!AudioManager.instance) {
      console.warn("Coin: Chưa có AudioManager trong Scene!");
    }

    if (this.collectSound && AudioManager.instance) {
      AudioManager.instance.playEffect(this.collectSound);
    }

    // Hủy object đồng xu
    this.node.destroy();
  }
}
