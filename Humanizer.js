// Humanizer.js - Модуль для имитации поведения человека
// Основано на логике из AdsPower RPA шаблонов

module.exports = {
  // Возвращает случайное целое число между min (включительно) и max (включительно)
  randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },

  // Имитация прокрутки колесиком мыши (Bezier curves)
  async smartScroll(page, distance = 1000) {
    await page.evaluate(async (dist) => {
      const config = {
        smoothness: 800, // ms
        stepMin: 10,
        stepMax: 25
      };

      const getScrollContainer = () => document.scrollingElement || document.body;
      const container = getScrollContainer();
      
      const start = container.scrollTop || window.scrollY;
      const targetPos = start + dist;

      // Кривая плавности (Ease In-Out Cubic)
      const ease = t => t < 0.5 ? 4 * t * t * t : 1 + 4 * (t - 1) ** 3;

      const simulateWheel = (d) => {
        try {
          container.dispatchEvent(new WheelEvent('wheel', { deltaY: d, bubbles: true }));
        } catch (e) {}
      };

      await new Promise(resolve => {
        const startTime = performance.now();
        const animate = (time) => {
          const progress = Math.min((time - startTime) / config.smoothness, 1);
          const current = start + dist * ease(progress);
          const delta = current - (container.scrollTop || window.scrollY);

          if (Math.abs(delta) > 1) {
            const step = Math.min(Math.max(config.stepMin, Math.random() * config.stepMax), Math.abs(delta));
            const d = delta > 0 ? step : -step;
            
            simulateWheel(d);
            window.scrollBy(0, d);
          }

          if (progress < 1) requestAnimationFrame(animate);
          else resolve();
        };
        requestAnimationFrame(animate);
      });
    }, distance);
  },

  // Случайная задержка (как waitTime randomInterval)
  async randomWait(min, max) {
    const time = Math.floor(Math.random() * (max - min + 1)) + min;
    return new Promise(r => setTimeout(r, time));
  },

  // Случайные движения мышью (бионические)
  async randomMouseMove(page) {
    // Реализуем через GhostCursor или простую кривую позже
    // Пока просто случайная точка
    const x = Math.floor(Math.random() * 500);
    const y = Math.floor(Math.random() * 500);
    try {
        await page.mouse.move(x, y, { steps: 10 });
    } catch(e) {}
  }
};
