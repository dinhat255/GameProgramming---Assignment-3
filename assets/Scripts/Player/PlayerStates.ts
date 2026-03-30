import { Vec2, director, instantiate } from "cc";
import type { PlayerController } from "./PlayerController";

export enum PlayerStateId {
  Idle = "idle",
  Run = "run",
  Jump = "jump",
  Fall = "fall",
  Die = "die",
}

export interface IPlayerState {
  enter(): void;
  update(dt: number): void;
  exit(): void;
}

abstract class PlayerStateBase implements IPlayerState {
  constructor(protected readonly controller: PlayerController) {}
  enter(): void {}
  update(_dt: number): void {}
  exit(): void {}
}

class DieState extends PlayerStateBase {
  private _timer = 0;

  enter(): void {
    // disable physic
    if (this.controller.rb) {
      this.controller.rb.linearVelocity = new Vec2(0, 0);
      this.controller.rb.gravityScale = 0;
    }

    // delay to die anim played
    this.controller.scheduleOnce(() => {
      if (this.controller.dieEffect) {
        const effect = instantiate(this.controller.dieEffect);
        if (this.controller.node.parent) {
          effect.setParent(this.controller.node.parent);
          effect.setPosition(this.controller.node.position);
        }
      }

      if (
        this.controller.visualRoot &&
        this.controller.visualRoot !== this.controller.node
      ) {
        this.controller.visualRoot.active = false;
      } else {
        this.controller.node.setScale(0, 0, 0);
      }
    }, 0.2);

    this._timer = 1.0;
  }

  update(dt: number): void {
    this._timer -= dt;
    if (this._timer <= 0) {
      director.loadScene(director.getScene().name);
    }
  }
}

class IdleState extends PlayerStateBase {
  update(_dt: number): void {
    this.controller.applyHorizontalMovement(0);

    if (this.controller.tryStartJump()) {
      return;
    }

    if (this.controller.shouldEnterFallStateFromGroundMovement) {
      this.controller.changeState(PlayerStateId.Fall);
      return;
    }

    if (this.controller.hasMoveInput) {
      this.controller.changeState(PlayerStateId.Run);
    }
  }
}

class RunState extends PlayerStateBase {
  update(_dt: number): void {
    this.controller.applyHorizontalMovement(this.controller.moveInput);

    if (this.controller.tryStartJump()) {
      return;
    }

    if (this.controller.shouldEnterFallStateFromGroundMovement) {
      this.controller.changeState(PlayerStateId.Fall);
      return;
    }

    if (!this.controller.hasMoveInput) {
      this.controller.changeState(PlayerStateId.Idle);
    }
  }
}

class JumpState extends PlayerStateBase {
  enter(): void {
    this.controller.startJumpImpulse();
  }

  update(_dt: number): void {
    this.controller.applyHorizontalMovement(this.controller.moveInput);

    if (this.controller.verticalVelocity <= 0) {
      this.controller.changeState(PlayerStateId.Fall);
    }
  }
}

class FallState extends PlayerStateBase {
  update(_dt: number): void {
    this.controller.applyHorizontalMovement(this.controller.moveInput);

    if (this.controller.tryStartJump()) {
      return;
    }

    if (this.controller.isGrounded && this.controller.verticalVelocity <= 1) {
      this.controller.changeState(
        this.controller.hasMoveInput ? PlayerStateId.Run : PlayerStateId.Idle,
      );
    }
  }
}

export function createPlayerStates(
  controller: PlayerController,
): Record<PlayerStateId, IPlayerState> {
  return {
    [PlayerStateId.Idle]: new IdleState(controller),
    [PlayerStateId.Run]: new RunState(controller),
    [PlayerStateId.Jump]: new JumpState(controller),
    [PlayerStateId.Fall]: new FallState(controller),
    [PlayerStateId.Die]: new DieState(controller),
  };
}
