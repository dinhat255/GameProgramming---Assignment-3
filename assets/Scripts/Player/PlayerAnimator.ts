import { _decorator, Component, Animation, AnimationClip, warn } from "cc";
const { ccclass, property } = _decorator;

export type AnimState =
  | "PlayerIdle"
  | "PlayerWalk"
  | "PlayerJump"
  | "PlayerFall"
  | "PlayerGameOver";

@ccclass("PlayerAnimator")
export class PlayerAnimator extends Component {
  @property({ type: AnimationClip })
  idleClip: AnimationClip | null = null;

  @property({ type: AnimationClip })
  walkClip: AnimationClip | null = null;

  @property({ type: AnimationClip })
  jumpClip: AnimationClip | null = null;

  @property({ type: AnimationClip })
  fallClip: AnimationClip | null = null;

  @property({ type: AnimationClip })
  gameOverClip: AnimationClip | null = null;

  private _anim: Animation | null = null;
  private _current: AnimState | "" = "";

  onLoad() {
    this._anim = this.getComponent(Animation);
    if (!this._anim) {
      warn("[PlayerAnimator] Missing Animation component.");
      return;
    }

    this.play("PlayerIdle");
  }

  play(state: AnimState) {
    if (this._current === state) return;
    if (!this._anim) return;

    const clip = this.resolveClipForState(state);
    if (!clip) {
      warn(`[PlayerAnimator] Missing clip: ${state}`);
      return;
    }

    if (!this._anim.clips.some((c) => c && c.name === clip.name)) {
      this._anim.addClip(clip, clip.name);
    }

    this._current = state;
    this._anim.defaultClip = clip;
    this._anim.play(clip.name);
  }

  private resolveClipForState(state: AnimState): AnimationClip | null {
    const directClipByState: Record<AnimState, AnimationClip | null> = {
      PlayerIdle: this.idleClip,
      PlayerWalk: this.walkClip,
      PlayerJump: this.jumpClip,
      PlayerFall: this.fallClip,
      PlayerGameOver: this.gameOverClip,
    };

    const direct = directClipByState[state];
    if (direct) {
      return direct;
    }

    if (!this._anim) {
      return null;
    }

    return this._anim.clips.find((c) => c && c.name === state) ?? null;
  }
}
