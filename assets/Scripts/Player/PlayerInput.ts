import {
  _decorator,
  Component,
  input,
  Input,
  EventKeyboard,
  KeyCode,
  warn,
} from "cc";
import { PlayerController } from "./PlayerController";

const { ccclass, requireComponent } = _decorator;

@ccclass("PlayerInput")
@requireComponent(PlayerController)
export class PlayerInput extends Component {
  private _controller: PlayerController | null = null;

  onLoad(): void {
    this._controller = this.getComponent(PlayerController);
    if (!this._controller) {
      warn("[PlayerInput] Missing PlayerController on the same node.");
    }
  }

  onEnable(): void {
    input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
  }

  onDisable(): void {
    input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
  }

  private onKeyDown(event: EventKeyboard): void {
    if (!this._controller) {
      return;
    }

    switch (event.keyCode) {
      case KeyCode.KEY_A:
      case KeyCode.ARROW_LEFT:
        this._controller.setMoveInput(-1);
        break;
      case KeyCode.KEY_D:
      case KeyCode.ARROW_RIGHT:
        this._controller.setMoveInput(1);
        break;
      case KeyCode.SPACE:
        this._controller.bufferJump();
        break;
    }
  }

  private onKeyUp(event: EventKeyboard): void {
    if (!this._controller) {
      return;
    }

    switch (event.keyCode) {
      case KeyCode.KEY_A:
      case KeyCode.ARROW_LEFT:
        if (this._controller.moveInput < 0) {
          this._controller.setMoveInput(0);
        }
        break;
      case KeyCode.KEY_D:
      case KeyCode.ARROW_RIGHT:
        if (this._controller.moveInput > 0) {
          this._controller.setMoveInput(0);
        }
        break;
    }
  }
}
