// Shared behaviour for /docs pages: theme toggle, copy buttons, active sidebar link, syntax highlighting.
(function () {
  const root = document.documentElement
  const KEY = "docs.theme"

  // Theme: remembered choice, else follow the OS.
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) root.dataset.theme = saved
  } catch (e) {}

  function isDark() {
    return root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches
  }

  document.addEventListener("DOMContentLoaded", function () {
    const btn = document.querySelector(".theme-btn")
    if (btn) {
      const paint = () => (btn.textContent = isDark() ? "☀" : "☾")
      paint()
      btn.addEventListener("click", function () {
        root.dataset.theme = isDark() ? "light" : "dark"
        try { localStorage.setItem(KEY, root.dataset.theme) } catch (e) {}
        paint()
      })
    }

    // Copy buttons on code blocks.
    document.querySelectorAll("pre").forEach(function (pre) {
      const b = document.createElement("button")
      b.className = "copy-btn"
      b.type = "button"
      b.textContent = "Copy"
      b.addEventListener("click", function () {
        const code = pre.querySelector("code") || pre
        navigator.clipboard.writeText(code.innerText).then(function () {
          b.textContent = "Copied"
          setTimeout(function () { b.textContent = "Copy" }, 1200)
        })
      })
      pre.appendChild(b)
    })

    // Highlight the sidebar link for the section currently on screen.
    const links = Array.from(document.querySelectorAll(".sidebar a[href^='#']"))
    const targets = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean)
    if ("IntersectionObserver" in window && targets.length) {
      const io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return
          links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id))
        })
      }, { rootMargin: "-20% 0px -70% 0px" })
      targets.forEach((t) => io.observe(t))
    }

    if (window.hljs) window.hljs.highlightAll()
  })
})()
