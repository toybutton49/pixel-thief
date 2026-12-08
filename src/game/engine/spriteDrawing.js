export function drawCenteredPixelSprite(
  ctx,
  sprite,
  x,
  y,
  scale,
  verticalOffset = 0
) {
  const width = sprite.width * scale;
  const height = sprite.height * scale;
  ctx.drawImage(
    sprite,
    Math.round(x - width / 2),
    Math.round(y - height / 2 + verticalOffset),
    width,
    height
  );
}
