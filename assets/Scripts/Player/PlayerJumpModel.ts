export class PlayerJumpModel {
  private _coyoteTimer = 0;
  private _jumpBufferTimer = 0;

  bufferJump(jumpBufferTime: number): void {
    this._jumpBufferTimer = jumpBufferTime;
  }

  update(dt: number, isGrounded: boolean, coyoteTime: number): void {
    if (isGrounded) {
      this._coyoteTimer = coyoteTime;
    } else {
      this._coyoteTimer = Math.max(0, this._coyoteTimer - dt);
    }

    this._jumpBufferTimer = Math.max(0, this._jumpBufferTimer - dt);
  }

  canStartJump(): boolean {
    return this._jumpBufferTimer > 0 && this._coyoteTimer > 0;
  }

  consumeJump(): void {
    this._jumpBufferTimer = 0;
    this._coyoteTimer = 0;
  }
}
