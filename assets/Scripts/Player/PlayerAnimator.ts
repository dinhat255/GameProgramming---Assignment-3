import { _decorator, Component, Animation, warn } from "cc";
const { ccclass } = _decorator;

export type AnimState =
  | "PlayerIdle"
  | "PlayerWalk"
  | "PlayerJump"
  | "PlayerFall"
  | "PlayerGameOver";

@ccclass("PlayerAnimator")
export class PlayerAnimator extends Component {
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

    const clip = this._anim.clips.find((c) => c && c.name === state);
    if (!clip) {
      warn(`[PlayerAnimator] Missing clip: ${state}`);
      return;
    }

    this._current = state;
    this._anim.play(state);
  }
}
