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
            observer?.unobserve(el)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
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
 * Handles special formats: "500+", "150rb+", "99.9%", "<0.5s", "95%", "80+", "20th", "4", "1.200+"
 */
export function animateCounter(
  el: HTMLElement,
  rawValue: string,
  duration: number = 2000
) {
  // Parse the raw value to extract numeric part and formatting
  const cleaned = rawValue.replace(/[^\d.]/g, '')
  const target = parseFloat(cleaned)
  if (isNaN(target) || target === 0) {
    el.textContent = rawValue
    return
  }

  const hasDecimal = cleaned.includes('.')
  const decimalPlaces = hasDecimal ? (cleaned.split('.')[1]?.length || 0) : 0

  // Build prefix and suffix
  const prefix = rawValue.startsWith('<') ? '<' : ''
  const numericStr = cleaned
  const idxStart = rawValue.indexOf(numericStr.charAt(0))
  const idxEnd = rawValue.lastIndexOf(numericStr.charAt(numericStr.length - 1))
  const prefixPart = rawValue.substring(0, idxStart)
  const suffixPart = rawValue.substring(idxEnd + 1)

  const actualPrefix = prefixPart || ''
  const actualSuffix = suffixPart || ''

  const startTime = performance.now()

  function update(currentTime: number) {
    const elapsed = currentTime - startTime
    const progress = Math.min(elapsed / duration, 1)

    // Ease out cubic
    const eased = 1 - Math.pow(1 - progress, 3)
    const current = eased * target

    if (hasDecimal) {
      el.textContent = actualPrefix + current.toFixed(decimalPlaces) + actualSuffix
    } else {
      // Check for special formatting like "1.200"
      if (rawValue.includes('.') && !rawValue.includes('%') && !rawValue.includes('s')) {
        // Thousand-separator dot like "1.200+"
        const num = Math.round(current)
        el.textContent = actualPrefix + num.toLocaleString('id-ID') + actualSuffix
      } else {
        el.textContent = actualPrefix + Math.round(current) + actualSuffix
      }
    }

    if (progress < 1) {
      requestAnimationFrame(update)
    } else {
      el.textContent = rawValue
    }
  }

  requestAnimationFrame(update)
}
