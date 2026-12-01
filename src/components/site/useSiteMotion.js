import { useEffect } from "react";

/**
 * Chuyển động chung cho website công khai (gắn một lần ở App):
 * - .site-card: ánh sáng theo con trỏ; .site-tile: nghiêng 3D theo con trỏ;
 * - .site-card hiện dần khi cuộn tới (bỏ qua thẻ đã có hiệu ứng framer-motion riêng);
 * - gợn sóng khi bấm .site-cta / .site-ripple.
 * Interactive Hero (src/styles/interactive-hero.css):
 * - mọi thẻ có lớp cảnh ánh sáng điện ảnh (.ih-deco), thẻ trong cùng nghiêng theo con trỏ, viền thẻ bên cạnh bắt ánh sáng;
 * - bấm vào thẻ: sóng sáng lan ra từ điểm bấm (.ih-press, --cx/--cy);
 * - màn hình cảm ứng: thẻ nằm giữa màn hình khi cuộn được bật sáng (.ih-focus).
 * Không áp dụng cho CMS (.facs-cms) – CMS có bộ chuyển động riêng.
 */
export default function useSiteMotion() {
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;
    let frame = 0;
    let last = null;
    let hovered = new Set();

    // Thẻ vừa rời chuột: trả vệt phản chiếu / độ nghiêng về vị trí ban đầu.
    const release = (el) => {
      el.style.removeProperty("--gx");
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
    };

    const orbs = document.getElementsByClassName("ih-orb");
    const apply = () => {
      frame = 0;
      // Khối kính 3D đầu trang: lệch nhẹ theo vị trí con trỏ trong cửa sổ.
      if (orbs.length && last && !reduce) {
        const hx = (last.clientX / window.innerWidth - 0.5).toFixed(3);
        const hy = (last.clientY / window.innerHeight - 0.5).toFixed(3);
        for (const orb of orbs) {
          orb.style.setProperty("--hx", hx);
          orb.style.setProperty("--hy", hy);
        }
      }
      const now = new Set();
      // Đọc hết vị trí trước rồi mới ghi (tránh bắt trình duyệt tính lại bố cục giữa các lần ghi).
      const chain = [];
      let el = last?.target instanceof Element ? last.target.closest(".site-card, .site-tile") : null;
      while (el) {
        chain.push([el, el.getBoundingClientRect()]);
        el = el.parentElement?.closest(".site-card, .site-tile") || null;
      }
      // Các thẻ cùng lưới với thẻ đang rê: chỉ cập nhật vị trí ánh sáng cho viền (không nghiêng).
      const lit = chain[0]?.[0];
      const siblings = [];
      if (lit?.parentElement) {
        for (const sib of lit.parentElement.children)
          if (sib !== lit && sib.classList.contains("site-card")) siblings.push([sib, sib.getBoundingClientRect()]);
      }
      for (const [sib, r] of siblings) {
        sib.style.setProperty("--mx", `${(last.clientX - r.left).toFixed(0)}px`);
        sib.style.setProperty("--my", `${(last.clientY - r.top).toFixed(0)}px`);
      }
      for (const [card, r] of chain) {
        now.add(card);
        const x = last.clientX - r.left;
        const y = last.clientY - r.top;
        card.style.setProperty("--mx", `${x.toFixed(0)}px`);
        card.style.setProperty("--my", `${y.toFixed(0)}px`);
        // Chỉ thẻ trong cùng (thẻ con nhất dưới con trỏ) được nghiêng: thẻ lồng nhau cùng nghiêng sẽ gây rung.
        if (!reduce && card === lit) {
          const px = Math.min(Math.max(x / r.width - 0.5, -0.5), 0.5);
          const py = Math.min(Math.max(y / r.height - 0.5, -0.5), 0.5);
          card.style.setProperty("--rx", `${(-py * 7).toFixed(2)}deg`);
          card.style.setProperty("--ry", `${(px * 9).toFixed(2)}deg`);
        }
        if (card.classList.contains("site-glass")) card.style.setProperty("--gx", `${x.toFixed(0)}px`);
      }
      hovered.forEach((old) => {
        if (!now.has(old)) release(old);
      });
      hovered = now;
    };
    const onLeaveWindow = () => {
      hovered.forEach(release);
      hovered = new Set();
    };
    document.addEventListener("pointerleave", onLeaveWindow);
    const onMove = (e) => {
      if (e.pointerType === "touch") return;
      last = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const onDown = (e) => {
      if (e.button !== 0) return;
      pressCard(e); // khi giảm chuyển động: chỉ loé sáng, không có sóng lan
      if (reduce) return;
      const host = e.target instanceof Element ? e.target.closest(".site-cta, .site-ripple") : null;
      if (!host || host.disabled || host.closest(".facs-cms")) return;
      const r = host.getBoundingClientRect();
      const size = Math.hypot(r.width, r.height) * 2;
      const dot = document.createElement("span");
      dot.className = "facs-ripple";
      dot.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;width:${size}px;height:${size}px`;
      host.appendChild(dot);
      setTimeout(() => dot.remove(), 650);
    };
    document.addEventListener("pointerdown", onDown);

    // Lớp cảnh của mọi thẻ (ánh sáng, tia sáng, vệt loé, hạt phim): các <span> rỗng, chỉ để vẽ, không đổi nội dung.
    const SEL = ".site-card, .site-tile";
    // Thẻ "lá": thẻ không chứa thẻ khác (nhận hiệu ứng bấm và bật sáng khi cuộn).
    const LEAF = ".site-card:not(:has(.site-card)), .site-tile";
    const decorate = (scope) => {
      const list = scope.matches?.(SEL) ? [scope] : [];
      scope.querySelectorAll?.(SEL).forEach((el) => list.push(el));
      list.forEach((card) => {
        if (card.closest(".facs-cms") || card.querySelector(":scope > .ih-deco")) return;
        const deco = document.createElement("span");
        deco.className = "ih-deco";
        deco.setAttribute("aria-hidden", "true");
        deco.innerHTML = '<span class="ih-scene"></span><span class="ih-flare"></span>';
        card.prepend(deco); // đặt đầu tiên để không làm lệch các quy tắc “con cuối” (khoảng cách, nút sát đáy)
      });
    };
    decorate(document.body);
    const dmo = new MutationObserver((records) =>
      records.forEach((rec) => {
        rec.addedNodes.forEach((n) => n instanceof Element && !n.closest(".ih-deco") && decorate(n));
        if (rec.target instanceof Element && rec.target.matches(SEL)) decorate(rec.target);
      }),
    );
    dmo.observe(document.body, { childList: true, subtree: true });

    // Bấm vào thẻ lưới (hoặc vào liên kết/nút trong thẻ lớn): sóng sáng lan ra từ điểm bấm.
    function pressCard(e) {
      const t = e.target instanceof Element ? e.target : null;
      if (!t || t.closest(".facs-cms, input, textarea, select, label")) return;
      const card = t.closest(LEAF) || (t.closest("a, button") && t.closest(".site-card"));
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--cx", `${(e.clientX - r.left).toFixed(0)}px`);
      card.style.setProperty("--cy", `${(e.clientY - r.top).toFixed(0)}px`);
      if (e.pointerType === "touch") {
        card.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(0)}px`);
        card.style.setProperty("--my", `${(e.clientY - r.top).toFixed(0)}px`);
      }
      card.classList.remove("ih-press");
      void card.offsetWidth; // chạy lại hiệu ứng khi bấm liên tiếp
      card.classList.add("ih-press");
      clearTimeout(card._ihPress);
      card._ihPress = setTimeout(() => card.classList.remove("ih-press"), 800);
    }

    // Màn hình cảm ứng: thẻ lưới gần giữa màn hình nhất được bật sáng khi cuộn.
    let fio = null;
    let fmo = null;
    let focused = null;
    let sframe = 0;
    const visible = new Set();
    const onScroll = () => {
      if (sframe) return;
      sframe = requestAnimationFrame(() => {
        sframe = 0;
        const mid = window.innerHeight / 2;
        let best = null;
        let bestD = Infinity;
        visible.forEach((el) => {
          if (!el.isConnected) return visible.delete(el);
          if (!el.classList.contains("is-in")) return;
          const r = el.getBoundingClientRect();
          const d = Math.abs(r.top + r.height / 2 - mid);
          if (d < bestD) [best, bestD] = [el, d];
        });
        if (best === focused) return;
        focused?.classList.remove("ih-focus");
        focused = best;
        if (best) {
          const r = best.getBoundingClientRect();
          best.style.setProperty("--mx", `${(r.width / 2).toFixed(0)}px`);
          best.style.setProperty("--my", "0px");
          best.classList.add("ih-focus");
        }
      });
    };
    if (window.matchMedia?.("(hover: none)").matches && "IntersectionObserver" in window) {
      fio = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => (en.isIntersecting ? visible.add(en.target) : visible.delete(en.target)));
          onScroll();
        },
        { rootMargin: "-25% 0px -25% 0px" },
      );
      const track = (scope) => {
        if (scope.matches?.(LEAF) && !scope.closest(".facs-cms")) fio.observe(scope);
        scope.querySelectorAll?.(LEAF).forEach((el) => !el.closest(".facs-cms") && fio.observe(el));
      };
      track(document.body);
      fmo = new MutationObserver((records) => records.forEach((rec) => rec.addedNodes.forEach((n) => n instanceof Element && track(n))));
      fmo.observe(document.body, { childList: true, subtree: true });
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    let io = null;
    let mo = null;
    if (!reduce && "IntersectionObserver" in window) {
      root.classList.add("site-reveal");
      io = new IntersectionObserver(
        (entries) => {
          entries
            .filter((en) => en.isIntersecting)
            .forEach((en, i) => {
              const el = en.target;
              el.style.transitionDelay = `${Math.min(i, 6) * 80}ms`;
              el.classList.add("is-in");
              io.unobserve(el);
              setTimeout(() => (el.style.transitionDelay = ""), 1000);
            });
        },
        { rootMargin: "0px 0px -8% 0px" },
      );
      const consider = (el) => {
        if (el.classList.contains("is-in") || el.closest(".facs-cms")) return;
        // Thẻ do framer-motion điều khiển (có opacity/transform inline) thì để framer lo, chỉ đánh dấu đã hiện.
        if (el.style.opacity !== "" || el.style.transform !== "") {
          el.classList.add("is-in");
          return;
        }
        io.observe(el);
      };
      const watch = (scope) => scope.querySelectorAll?.(".site-card:not(.is-in)").forEach(consider);
      // Chờ một khung hình để framer-motion kịp gắn style ban đầu.
      requestAnimationFrame(() => watch(document.body));
      mo = new MutationObserver((records) => {
        requestAnimationFrame(() => {
          for (const rec of records)
            rec.addedNodes.forEach((n) => {
              if (!(n instanceof Element)) return;
              if (n.matches(".site-card:not(.is-in)")) consider(n);
              watch(n);
            });
        });
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeaveWindow);
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(sframe);
      fio?.disconnect();
      dmo.disconnect();
      fmo?.disconnect();
      focused?.classList.remove("ih-focus");
      io?.disconnect();
      mo?.disconnect();
      root.classList.remove("site-reveal");
    };
  }, []);
}
