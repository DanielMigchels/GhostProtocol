import * as T from './vendor/three.module.js';
import { glove, limb, between } from './weapon.js';

export function clipboard() {
  const root = new T.Group();
  const wood = new T.MeshStandardMaterial({ color: 0x564633, roughness: 0.95 });
  const metal = new T.MeshStandardMaterial({ color: 0x55584b, metalness: 0.55, roughness: 0.6 });
  const board = new T.Mesh(new T.BoxGeometry(0.52, 0.62, 0.018), wood);
  root.add(board);

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 896;
  const ctx = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const paper = new T.Mesh(new T.PlaneGeometry(0.47, 0.56), new T.MeshBasicMaterial({ map }));
  paper.position.z = 0.01;
  root.add(paper);
  const clip = new T.Mesh(new T.BoxGeometry(0.14, 0.035, 0.018), metal);
  clip.position.set(0, 0.285, 0.02);
  root.add(clip);
  const hand = glove(-1),
    sleeve = limb('sleeve');
  root.add(hand, sleeve);
  hand.position.set(-0.253, -0.15, 0.04);
  hand.rotation.set(0, 0, -0.3);
  const wrist = new T.Vector3();
  hand.wristOffset(wrist).add(hand.position);
  between(sleeve, new T.Vector3(-0.37, -0.42, 0.18), wrist);
  root.position.set(0, -0.04, -0.78);
  root.rotation.z = -0.035;

  let previous = '';
  root.updateScores = (heading, title, rows) => {
    const current = JSON.stringify([heading, title, rows]);
    if (previous === current) return;
    previous = current;
    ctx.fillStyle = '#d5cba6';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#35382a';
    ctx.font = 'bold 25px monospace';
    ctx.fillText(heading.toUpperCase(), 42, 65, 680);
    ctx.font = 'bold 42px monospace';
    ctx.fillText(title.toUpperCase(), 42, 124, 680);
    ctx.fillRect(42, 146, 684, 3);
    ctx.font = 'bold 22px monospace';
    ctx.fillText('CALLSIGN', 48, 190);
    ctx.fillText('TEAM', 390, 190);
    ctx.textAlign = 'right';
    ctx.fillText('K / D', 714, 190);
    const step = 49;
    rows.slice(0, 12).forEach((row, i) => {
      const y = 235 + i * step;
      if (row.mine) {
        ctx.fillStyle = '#a8ab78';
        ctx.fillRect(36, y - 28, 696, 39);
      }
      ctx.fillStyle = '#242a20';
      ctx.textAlign = 'left';
      ctx.font = '26px monospace';
      ctx.fillText(row.name, 48, y, 320);
      ctx.fillText(row.side, 390, y, 130);
      ctx.textAlign = 'right';
      ctx.fillText(row.stats, 714, y, 170);
      ctx.fillStyle = '#999a7c';
      ctx.fillRect(42, y + 15, 684, 1);
    });
    ctx.textAlign = 'left';
    ctx.fillStyle = '#676c52';
    ctx.font = '20px monospace';
    ctx.fillText('FIELD RECORD  /  HOLD TAB', 42, 850);
    map.needsUpdate = true;
  };
  root.visible = false;
  return root;
}
