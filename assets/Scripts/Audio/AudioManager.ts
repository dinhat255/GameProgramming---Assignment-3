import {
  _decorator,
  Component,
  Node,
  AudioSource,
  AudioClip,
  director,
} from "cc";
const { ccclass, property } = _decorator;

@ccclass("AudioManager")
export class AudioManager extends Component {
  public static instance: AudioManager = null;

  @property(AudioSource)
  musicSource: AudioSource = null;

  @property(AudioSource)
  effectSource: AudioSource = null;

  @property({ tooltip: "Tự động phát nhạc này khi bắt đầu" })
  autoPlayMusic: boolean = true;

  onLoad() {
    if (AudioManager.instance === null) {
      AudioManager.instance = this;
      director.addPersistRootNode(this.node); // Giữ node này tồn tại qua các scene
    } else {
      // Nếu đã có instance rồi (từ lần chơi trước), thì hủy cái Node MỚI này đi
      // Tuy nhiên, phải rất cẩn thận vì có thể node cũ đã bị hủy nhầm
      if (AudioManager.instance.isValid) {
        this.node.destroy();
        return;
      } else {
        // Nếu instance cũ không còn hợp lệ (đã bị destroy), thì gán lại cái mới này làm instance
        AudioManager.instance = this;
        director.addPersistRootNode(this.node);
      }
    }
  }

  start() {
    if (this.autoPlayMusic && this.musicSource && this.musicSource.clip) {
      this.playMusic(this.musicSource.clip, true);
    }
  }

  /**
   * Phát nhạc nền (BGM) - lặp lại
   * @param clip AudioClip nhạc nền
   * @param loop Có lặp lại hay không (mặc định là true)
   */
  playMusic(clip: AudioClip, loop: boolean = true) {
    if (this.musicSource) {
      this.musicSource.stop();
      this.musicSource.clip = clip;
      this.musicSource.loop = loop;
      this.musicSource.play();
    }
  }

  /**
   * Phát hiệu ứng âm thanh (SFX) - không lặp
   * @param clip AudioClip hiệu ứng
   * @param volume m lượng (0.0 đến 1.0)
   */
  playEffect(clip: AudioClip, volume: number = 1.0) {
    if (!this.effectSource) {
      console.error("AudioManager: Chưa gắn AudioSource vào ô Effect Source!");
      return;
    }

    if (!clip) {
      console.error("AudioManager: playEffect được gọi với clip null!");
      return;
    }

    // playOneShot cho phép phát chồng nhiều âm thanh cùng lúc
    this.effectSource.playOneShot(clip, volume);
  }

  /**
   * Dừng nhạc nền
   */
  stopMusic() {
    if (this.musicSource) {
      this.musicSource.stop();
    }
  }
}
