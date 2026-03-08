import { onMounted, onUnmounted } from 'vue'

/**
 * Composable that observes all elements with `data-reveal` attribute
 * and adds `revealed` class when they enter the viewport.
 *
 * Usage: just call useScrollReveal() in setup, then add data-reveal to sections.
 * Optionally add data-reveal-delay="200" for staggered reveals (ms).
 */
export function useScrollReveal() {
  let observer: IntersectionObserver | null = null

  onMounted(() => {
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement
            const delay = parseInt(el.dataset.revealDelay || '0', 10)

            setTimeout(() => {
              el.classList.add('revealed')
            }, delay)

            // Optional: only trigger once for scroll reveal
            observer?.unobserve(el)
          }
        })
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px' // Trigger slightly before fully visible
      }
    )

    document.querySelectorAll('[data-reveal]').forEach((el) => {
      observer?.observe(el)
    })
  })

  onUnmounted(() => {
    observer?.disconnect()
  })
}

/**
 * Animate a number from 0 to target.
 * Robust parser for special formats: "500+", "1.200+", "95%", "99.9%", "<0.5s", "20th"
 */
export function animateCounter(
  el: HTMLElement,
  rawValue: string,
  duration: number = 2000
) {
  const containsPercent = rawValue.includes('%')
  const containsSeconds = rawValue.toLowerCase().includes('s')

  let cleaned = rawValue
  let isThousandSeparator = false

  if (!containsPercent && !containsSeconds && rawValue.includes('.')) {
    isThousandSeparator = true
    cleaned = rawValue.replace(/\./g, '')
  }
  cleaned = cleaned.replace(/[^\d.]/g, '')

  const target = parseFloat(cleaned)
  if (isNaN(target) || target === 0) {
    el.textContent = rawValue
    return
  }

  const hasDecimal = !isThousandSeparator && cleaned.includes('.')
  const decimalPlaces = hasDecimal ? (cleaned.split('.')[1]?.length || 0) : 0

  // Build prefix and suffix by removing the numeric core from the raw string
  // This is tricky if there are dots/commas we want to preserve in the final output
  const numericMatch = rawValue.match(/[\d.,]+/)
  const numericPart = numericMatch ? numericMatch[0] : ''
  const idx = rawValue.indexOf(numericPart)
  const actualPrefix = rawValue.substring(0, idx)
  const actualSuffix = rawValue.substring(idx + numericPart.length)

  const startTime = performance.now()

  function update(currentTime: number) {
    const elapsed = currentTime - startTime
    const progress = Math.min(elapsed / duration, 1)

    // Ease out expo for a smoother finish
    const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress)
    const current = eased * target

    if (isThousandSeparator) {
      const num = Math.round(current)
      // Use Indonesian locale for 1.200 style
      el.textContent = actualPrefix + num.toLocaleString('id-ID') + actualSuffix
    } else if (hasDecimal) {
      el.textContent = actualPrefix + current.toFixed(decimalPlaces) + actualSuffix
    } else {
      el.textContent = actualPrefix + Math.round(current) + actualSuffix
    }

    if (progress < 1) {
      requestAnimationFrame(update)
    } else {
      el.textContent = rawValue // Set to exact original value to avoid rounding offset
    }
  }

  requestAnimationFrame(update)
}

