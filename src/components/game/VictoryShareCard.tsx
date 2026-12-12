import { getRankTier } from '@/lib/rankSystem';
import { GAME_SHARE_URL } from '@/lib/appVersion';

export interface VictoryCardParams {
  playerName: string;
  modeLabel: string;
  winStreak: number;
  rankPoints: number;
  referralCode: string;
  coinsWon?: number;
}

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

export const generateVictoryCardBlob = async (params: VictoryCardParams): Promise<Blob | null> => {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const tier = getRankTier(params.rankPoints);

  // Dark neon background gradient
  const bg = ctx.createRadialGradient(540, 420, 80, 540, 540, 760);
  bg.addColorStop(0, '#1e1342');
  bg.addColorStop(0.6, '#0d0c1d');
  bg.addColorStop(1, '#070710');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1080);

  // Subtle neon grid lines
  ctx.strokeStyle = 'rgba(0, 255, 255, 0.07)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 1080; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1080);
    ctx.stroke();
  }
  for (let y = 0; y <= 1080; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1080, y);
    ctx.stroke();
  }

  // Outer glowing card frame
  ctx.save();
  ctx.shadowColor = '#00ffff';
  ctx.shadowBlur = 35;
  ctx.strokeStyle = '#00ffff';
  ctx.lineWidth = 5;
  drawRoundedRect(ctx, 72, 72, 936, 936, 48);
  ctx.stroke();
  ctx.restore();

  // Inner dark glass fill
  ctx.fillStyle = 'rgba(14, 16, 34, 0.78)';
  drawRoundedRect(ctx, 76, 76, 928, 928, 44);
  ctx.fill();

  // Header brand title
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px Orbitron, sans-serif';
  ctx.fillStyle = '#00ffff';
  ctx.fillText('TIC TAC TOE VEXLYRA', 540, 165);

  // Victory Trophy & Headline
  ctx.font = '120px sans-serif';
  ctx.fillText('🏆', 540, 315);

  ctx.save();
  ctx.shadowColor = '#ff1493';
  ctx.shadowBlur = 24;
  ctx.font = '900 72px Orbitron, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('VICTORY!', 540, 415);
  ctx.restore();

  // Player Name
  ctx.font = 'bold 46px Orbitron, sans-serif';
  ctx.fillStyle = '#00ffff';
  ctx.fillText(params.playerName.slice(0, 20), 540, 495);

  // Mode subtitle
  ctx.font = '600 30px sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(params.modeLabel, 540, 548);

  // 3 Stat Tiles
  const stats = [
    { label: 'RANK', value: `${tier.icon} ${tier.name}`, color: tier.hexColor },
    { label: 'STREAK', value: `🔥 ${Math.max(1, params.winStreak)}`, color: '#fb923c' },
    {
      label: params.coinsWon && params.coinsWon > 0 ? 'WON' : 'RATING',
      value: params.coinsWon && params.coinsWon > 0 ? `+${params.coinsWon} 🪙` : `${params.rankPoints} RP`,
      color: '#facc15',
    },
  ];

  stats.forEach((stat, idx) => {
    const x = 128 + idx * 282;
    const y = 610;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, x, y, 256, 150, 24);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 22px Orbitron, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(stat.label, x + 128, y + 48);

    ctx.font = 'bold 34px Orbitron, sans-serif';
    ctx.fillStyle = stat.color;
    ctx.fillText(stat.value, x + 128, y + 108);
  });

  // Referral footer box
  ctx.fillStyle = 'rgba(255, 20, 147, 0.12)';
  ctx.strokeStyle = 'rgba(255, 20, 147, 0.45)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 180, 820, 720, 118, 24);
  ctx.fill();
  ctx.stroke();

  ctx.font = '600 24px sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('Challenge me & get +20 FREE coins with code:', 540, 868);

  ctx.font = 'bold 38px Orbitron, monospace';
  ctx.fillStyle = '#ff69b4';
  ctx.fillText(params.referralCode, 540, 916);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
};

export const shareOrDownloadVictoryCard = async (
  params: VictoryCardParams
): Promise<'shared' | 'downloaded' | 'failed'> => {
  try {
    const blob = await generateVictoryCardBlob(params);
    if (!blob) return 'failed';

    const shareUrl = `${GAME_SHARE_URL}?ref=${encodeURIComponent(params.referralCode)}`;
    const shareText = `🏆 I just won in Tic Tac Toe Vexlyra (${params.modeLabel})! Play here & use my code ${params.referralCode} for +20 bonus coins: ${shareUrl}`;
    const file = new File([blob], 'tic-tac-toe-vexlyra-victory.png', { type: 'image/png' });

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        title: 'Tic Tac Toe Vexlyra Victory!',
        text: shareText,
        url: shareUrl,
        files: [file],
      });
      return 'shared';
    }

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({
        title: 'Tic Tac Toe Vexlyra Victory!',
        text: shareText,
        url: shareUrl,
      });
      return 'shared';
    }

    // Download PNG + copy invite caption
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tic-tac-toe-vexlyra-victory.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareText).catch(() => {});
    }

    return 'downloaded';
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      return 'shared';
    }
    return 'failed';
  }
};
