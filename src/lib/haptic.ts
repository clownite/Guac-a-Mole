export function calmTap() {
  const app = (window as unknown as {
    Telegram?: { WebApp?: { initData?: string; platform?: string; HapticFeedback?: { impactOccurred?: (style: string) => void } } };
  }).Telegram?.WebApp;
  const insideTelegram = Boolean(app && (app.initData || (app.platform && app.platform !== "unknown")));
  if (insideTelegram && app?.HapticFeedback?.impactOccurred) {
    app.HapticFeedback.impactOccurred("soft");
    return;
  }
  navigator.vibrate?.(18);
}
