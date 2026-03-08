const crypto = require('crypto');
const path = require('path');
const { createCanvas, registerFont } = require('canvas');
const { env } = require('../../config');
const storageProvider = require('../providers/storage');

let fontRegistered = false;

const CARD_WIDTH = env.shareCardWidth;
const CARD_HEIGHT = env.shareCardHeight;

const pad2 = (value) => String(value).padStart(2, '0');

const formatDateLabel = (input = new Date()) => {
  const date = new Date(input);
  return `${date.getFullYear()}.${pad2(date.getMonth() + 1)}.${pad2(date.getDate())}`;
};

const maybeRegisterCustomFont = () => {
  if (fontRegistered) return;
  fontRegistered = true;

  if (!env.shareCardFontPath) return;

  try {
    registerFont(path.resolve(env.shareCardFontPath), { family: 'FortuneCardCN' });
  } catch (error) {
    // Keep default font fallback; generation should not fail due to font setup.
  }
};

const roundedRect = (ctx, x, y, width, height, radius) => {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
};

const splitTextLines = (ctx, text, maxWidth) => {
  const source = String(text || '');
  const paragraphList = source.split(/\r?\n/);
  const lines = [];

  for (const paragraph of paragraphList) {
    if (!paragraph) {
      lines.push('');
      continue;
    }

    let current = '';
    for (const char of [...paragraph]) {
      const candidate = `${current}${char}`;
      const isFit = ctx.measureText(candidate).width <= maxWidth;

      if (isFit || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = char;
      }
    }

    if (current) {
      lines.push(current);
    }
  }

  return lines;
};

const fitLines = (ctx, lines, maxWidth, maxLines) => {
  if (!Number.isInteger(maxLines) || maxLines <= 0 || lines.length <= maxLines) {
    return lines;
  }

  const result = lines.slice(0, maxLines);
  let lastLine = result[maxLines - 1].trimEnd();

  while (lastLine.length > 0 && ctx.measureText(`${lastLine}...`).width > maxWidth) {
    lastLine = lastLine.slice(0, -1);
  }

  result[maxLines - 1] = lastLine ? `${lastLine}...` : '...';
  return result;
};

const drawWrappedText = (ctx, { text, x, y, maxWidth, lineHeight, maxLines }) => {
  const lines = fitLines(ctx, splitTextLines(ctx, text, maxWidth), maxWidth, maxLines);

  lines.forEach((line, index) => {
    ctx.fillText(line, x, y + index * lineHeight);
  });

  return y + lines.length * lineHeight;
};

const drawBackground = (ctx) => {
  const gradient = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  gradient.addColorStop(0, '#f4e7ca');
  gradient.addColorStop(1, '#ead3a2');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#8e2a2a';
  ctx.beginPath();
  ctx.arc(CARD_WIDTH * 0.15, CARD_HEIGHT * 0.08, CARD_WIDTH * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(CARD_WIDTH * 0.9, CARD_HEIGHT * 0.2, CARD_WIDTH * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(CARD_WIDTH * 0.8, CARD_HEIGHT * 0.9, CARD_WIDTH * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const getCardFontFamily = () =>
  '"FortuneCardCN","Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';

const renderShareCardBuffer = (sign) => {
  maybeRegisterCustomFont();

  const canvas = createCanvas(CARD_WIDTH, CARD_HEIGHT);
  const ctx = canvas.getContext('2d');

  drawBackground(ctx);

  const outerX = Math.round(CARD_WIDTH * 0.06);
  const outerY = Math.round(CARD_HEIGHT * 0.05);
  const outerW = CARD_WIDTH - outerX * 2;
  const outerH = CARD_HEIGHT - outerY * 2;

  roundedRect(ctx, outerX, outerY, outerW, outerH, 36);
  ctx.fillStyle = '#fffaf1';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#d2b17a';
  ctx.stroke();

  const innerGap = 28;
  roundedRect(
    ctx,
    outerX + innerGap,
    outerY + innerGap,
    outerW - innerGap * 2,
    outerH - innerGap * 2,
    24
  );
  ctx.strokeStyle = '#ecdab7';
  ctx.lineWidth = 2;
  ctx.stroke();

  const levelName = sign.level_name || sign.level || '中平';
  const systemName = sign.system_name || '灵签';
  const fontFamily = getCardFontFamily();
  const contentWidth = outerW - 132;
  const left = outerX + 66;
  let cursorY = outerY + 140;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#8b2c2c';
  ctx.font = `700 64px ${fontFamily}`;
  ctx.fillText('每日上上签', CARD_WIDTH / 2, cursorY);

  cursorY += 64;
  ctx.font = `400 34px ${fontFamily}`;
  ctx.fillStyle = '#9b6d2f';
  ctx.fillText(formatDateLabel(), CARD_WIDTH / 2, cursorY);

  cursorY += 88;
  ctx.fillStyle = '#7b4a18';
  ctx.font = `600 44px ${fontFamily}`;
  ctx.fillText(systemName, CARD_WIDTH / 2, cursorY);

  cursorY += 66;
  ctx.font = `700 56px ${fontFamily}`;
  ctx.fillStyle = '#702218';
  ctx.fillText(`第 ${sign.sign_number} 签`, CARD_WIDTH / 2, cursorY);

  cursorY += 96;
  ctx.fillStyle = '#5c2a16';
  ctx.font = `700 68px ${fontFamily}`;
  ctx.fillText(sign.title, CARD_WIDTH / 2, cursorY);

  if (levelName) {
    cursorY += 66;
    ctx.font = `600 40px ${fontFamily}`;
    ctx.fillStyle = '#9a3a2d';
    ctx.fillText(levelName, CARD_WIDTH / 2, cursorY);
  }

  cursorY += 116;
  ctx.textAlign = 'left';
  ctx.font = `500 40px ${fontFamily}`;
  ctx.fillStyle = '#4f2b18';
  cursorY = drawWrappedText(ctx, {
    text: sign.poem,
    x: left,
    y: cursorY,
    maxWidth: contentWidth,
    lineHeight: 60,
    maxLines: 8
  });

  cursorY += 54;
  ctx.fillStyle = '#6a4c2a';
  ctx.font = `600 36px ${fontFamily}`;
  cursorY = drawWrappedText(ctx, {
    text: `解读：${sign.summary || ''}`,
    x: left,
    y: cursorY,
    maxWidth: contentWidth,
    lineHeight: 52,
    maxLines: 6
  });

  const footerY = outerY + outerH - 120;
  ctx.textAlign = 'center';
  ctx.font = `400 30px ${fontFamily}`;
  ctx.fillStyle = '#9a7a46';
  ctx.fillText('内容仅供文化交流与个人参考', CARD_WIDTH / 2, footerY);

  ctx.font = `400 26px ${fontFamily}`;
  ctx.fillStyle = '#b3935f';
  ctx.fillText('Daily Fortune', CARD_WIDTH / 2, footerY + 44);

  return canvas.toBuffer('image/png');
};

const buildObjectKey = (signId) => {
  const now = new Date();
  const datePart = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}`;
  const randomPart = crypto.randomBytes(4).toString('hex');
  const prefix = String(env.ossObjectPrefix || 'share-cards').replace(/^\/+|\/+$/g, '');
  return `${prefix}/${datePart}/sign-${signId}-${Date.now()}-${randomPart}.png`;
};

const generateAndUploadShareCard = async (sign) => {
  if (!sign || !Number.isInteger(Number(sign.id))) {
    const error = new Error('Valid sign payload is required for share card generation');
    error.status = 500;
    throw error;
  }

  const imageBuffer = renderShareCardBuffer(sign);
  const objectKey = buildObjectKey(sign.id);
  const cardUrl = await storageProvider.uploadBuffer({
    key: objectKey,
    buffer: imageBuffer,
    contentType: 'image/png'
  });

  return {
    objectKey,
    cardUrl
  };
};

module.exports = {
  generateAndUploadShareCard
};
