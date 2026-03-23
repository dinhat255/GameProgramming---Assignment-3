import {
  _decorator,
  Component,
  Node,
  director,
  game,
  Sprite,
  SpriteFrame,
} from "cc";
import { AudioManager } from "../Audio/AudioManager";
const { ccclass, property } = _decorator;

@ccclass("PauseManager")
export class PauseManager extends Component {
  @property({ type: Node, tooltip: "Node chứa menu pause (Panel)" })
  pauseMenuNode: Node | null = null;

  @property({ type: Sprite, tooltip: "Sprite component của nút Sound On/Off" })
  soundBtnSprite: Sprite | null = null;

  @property({ type: SpriteFrame, tooltip: "Ảnh nút bật âm thanh (hình loa)" })
  soundOnSprite: SpriteFrame | null = null;

  @property({
    type: SpriteFrame,
    tooltip: "Ảnh nút tắt âm thanh (hình loa gạch chéo)",
  })
  soundOffSprite: SpriteFrame | null = null;

  private _isMuted: boolean = false;

  onLoad() {
    // Đảm bảo menu pause bị ẩn khi bắt đầu game
    if (this.pauseMenuNode) {
      this.pauseMenuNode.active = false;
    }

    // Khởi tạo trạng thái nút âm thanh
    this.updateSoundButtonUI();
  }

  // Hàm gọi khi nhấn nút Pause
  public pauseGame() {
    if (this.pauseMenuNode) {
      this.pauseMenuNode.active = true;
      // Cập nhật lại UI nút âm thanh mỗi khi mở menu (để đồng bộ nếu có thay đổi)
      this.updateSoundButtonUI();
    }
    // Dừng hoàn toàn logic game (bao gồm vật lý, update, animation)
    director.pause();
  }

  // Hàm gọi khi nhấn nút Resume hoặc nút đóng trong menu
  public resumeGame() {
    if (this.pauseMenuNode) {
      this.pauseMenuNode.active = false;
    }
    // Tiếp tục logic game
    director.resume();
  }

  // Hàm tiện ích để restart game (nếu cần trong menu pause)
  public restartGame() {
    director.resume(); // Đảm bảo resume trước khi load lại
    director.loadScene(director.getScene().name);
  }

  // Hàm quay về menu chính (nếu có)
  public quitToMenu() {
    director.resume();
    // Thay 'MainMenu' bằng tên scene menu của bạn
    // director.loadScene('MainMenu');
    game.end(); // Hoặc thoát game
  }

  /**
   * Bật/Tắt âm thanh toàn game
   */
  public toggleSound() {
    if (!AudioManager.instance) {
      console.warn("PauseManager: Chưa có AudioManager!");
      return;
    }

    // Đảo ngược trạng thái mute
    this._isMuted = !this._isMuted;

    // Gọi AudioManager (cần thêm logic setVolume = 0 hoặc pause music bên AudioManager)
    if (this._isMuted) {
      this.setGlobalVolume(0);
    } else {
      this.setGlobalVolume(1);
    }

    // Cập nhật lại hình ảnh nút bấm
    this.updateSoundButtonUI();
  }

  private updateSoundButtonUI() {
    if (!this.soundBtnSprite) return;

    if (this._isMuted) {
      if (this.soundOffSprite)
        this.soundBtnSprite.spriteFrame = this.soundOffSprite;
    } else {
      if (this.soundOnSprite)
        this.soundBtnSprite.spriteFrame = this.soundOnSprite;
    }
  }

  private setGlobalVolume(volume: number) {
    if (!AudioManager.instance) return;

    // Chỉnh volume của nhạc nền
    if (AudioManager.instance.musicSource) {
      AudioManager.instance.musicSource.volume = volume;
    }

    // Chỉnh volume của hiệu ứng
    if (AudioManager.instance.effectSource) {
      AudioManager.instance.effectSource.volume = volume;
    }
  }
}
