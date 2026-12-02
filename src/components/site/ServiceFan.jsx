import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { getServiceContent, serviceGroups, services } from "../../data/services";

// 9 dịch vụ như một hàng thẻ đứng xếp lớp cạnh nhau theo thứ tự (gáy thẻ ghi tên dịch vụ).
// Ban đầu các thẻ chụm vào một chỗ, cuộn tới thì lần lượt dàn ra. Rê chuột: thẻ trồi lên.
// Bấm (hoặc phím mũi tên): thẻ nhảy ra hẳn — các thẻ phía sau dạt sang để lộ trọn mặt thẻ —
// và bảng bên cạnh mới chuyển sang nội dung của dịch vụ đó.
const GROUP_OF = Object.fromEntries(serviceGroups.flatMap((group, gi) => group.slugs.map((slug) => [slug, gi])));
const JITTER = [-3, 2, -1.5, 3.5, -3.5, 1.5, -2, 3, -1];
const N = services.length;

function layout(width, active) {
  const compact = width < 560;
  const cardW = Math.round(Math.min(212, Math.max(compact ? 118 : 170, width * 0.27)));
  const cardH = Math.round(cardW * 1.42);
  // Chế độ "mở": thẻ được chọn lộ trọn mặt, các thẻ khác chỉ lộ gáy (cần gáy rộng tối thiểu 40px).
  const last = active === N - 1;
  const strip = last ? (width - cardW) / (N - 1) : (width - 2 * cardW) / (N - 2);
  const open = strip >= 40;
  const step = open ? strip : (width - cardW) / (N - 1);
  const xs = services.map((_, i) => (open && !last && i > active ? (i - 1) * step + cardW : i * step));
  const pop = compact ? 26 : 42;
  return { cardW, cardH, xs, open, pop, compact, height: cardH + pop + 14 };
}

export default function ServiceFan({ isVi }) {
  const reduce = useReducedMotion();
  const stageRef = useRef(null);
  const cardRefs = useRef([]);
  const [width, setWidth] = useState(720);
  const [entered, setEntered] = useState(false);
  const [settled, setSettled] = useState(false);
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState(null);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const spread = entered || Boolean(reduce);
  const g = layout(width, active);
  const service = getServiceContent(services[active], isVi);
  const group = serviceGroups[GROUP_OF[services[active].slug]];

  const onEnter = () => {
    if (entered) return;
    setEntered(true);
    setTimeout(() => setSettled(true), 1300);
  };
  const onKeyDown = (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = (active + (event.key === "ArrowRight" ? 1 : -1) + N) % N;
    setActive(next);
    cardRefs.current[next]?.focus();
  };

  return (
    <div className="svc-deck">
      <motion.div
        ref={stageRef}
        className="svc-deck__stage"
        style={{ height: g.height }}
        viewport={{ once: true, amount: 0.35 }}
        onViewportEnter={onEnter}
        role="tablist"
        aria-label={isVi ? "9 dịch vụ của FACS" : "FACS's 9 services"}
        onKeyDown={onKeyDown}
      >
        <span className="svc-deck__floor" aria-hidden="true" />
        {services.map((item, i) => {
          const Icon = item.icon;
          const content = getServiceContent(item, isVi);
          const isActive = i === active;
          const exposed = spread && (isActive || i === N - 1);
          const lift = !spread ? 0 : isActive ? g.pop : hover === i ? g.pop * 0.45 : 0;
          return (
            <motion.button
              key={item.slug}
              ref={(el) => (cardRefs.current[i] = el)}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={content.title}
              tabIndex={isActive ? 0 : -1}
              className={`svc-deck__card svc-deck__card--g${GROUP_OF[item.slug]}${isActive && spread ? " is-active" : ""}${exposed ? " is-exposed" : ""}${g.compact ? " is-compact" : ""}`}
              style={{ width: g.cardW, height: g.cardH, top: g.pop + 6, zIndex: !g.open && isActive ? N + 1 : i + 1 }}
              initial={false}
              animate={{
                x: spread ? g.xs[i] : (width - g.cardW) / 2 + i * 1.5,
                y: -lift,
                rotate: spread ? 0 : JITTER[i],
                scale: isActive && spread ? 1.04 : 1,
              }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 170, damping: 22, mass: 0.85, delay: spread && !settled ? i * 0.06 : 0 }}
              onClick={() => setActive(i)}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover((h) => (h === i ? null : h))}
            >
              <span className="svc-deck__spine" aria-hidden="true">
                <span className="svc-deck__icon"><Icon size={g.compact ? 15 : 18} strokeWidth={1.9} /></span>
                <span className="svc-deck__spine-title">{content.title}</span>
              </span>
              <span className="svc-deck__face" aria-hidden="true">
                <span className="svc-deck__title">{content.title}</span>
              </span>
              <span className="svc-deck__mark" aria-hidden="true"><Icon size={g.compact ? 48 : 78} strokeWidth={1.1} /></span>
            </motion.button>
          );
        })}
      </motion.div>

      <div className="svc-deck__panel site-card" role="tabpanel" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={service.slug}
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -10 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={`svc-deck__group svc-deck__group--g${GROUP_OF[service.slug]}`}>{isVi ? group.titleVi : group.title}</div>
            <h3 className="svc-deck__heading">{service.title}</h3>
            <p className="svc-deck__desc">{service.desc}</p>
            <ul className="svc-deck__points">
              {service.details.map((point) => (
                <li key={point}><Check size={16} strokeWidth={2.4} aria-hidden="true" />{point}</li>
              ))}
            </ul>
            <div className="svc-deck__foot">
              <Link to={`/services/${service.slug}`} className="site-more">
                {isVi ? "Tìm hiểu thêm" : "Learn More"}<ArrowRight size={16} />
              </Link>
              <span className="svc-deck__count" aria-hidden="true">{active + 1}/{N}</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
