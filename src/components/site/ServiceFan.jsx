import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { getServiceContent, serviceGroups, services } from "../../data/services";

// 9 dịch vụ như một xấp thẻ: ban đầu chụm vào nhau, cuộn tới thì xòe ra như cánh quạt.
// Rê chuột lên thẻ: thẻ nhô lên để xem; bấm (hoặc phím mũi tên): thẻ nổi hẳn lên và bảng bên cạnh
// hiển thị thông tin dịch vụ tương ứng.
const GROUP_OF = Object.fromEntries(serviceGroups.flatMap((group, gi) => group.slugs.map((slug) => [slug, gi])));
const JITTER = [-4, 3, -2, 5, -5, 2, -3, 4, -1];

// Kích thước xấp thẻ theo bề rộng khung.
function geometry(width) {
  const compact = width < 560;
  const cardW = compact ? Math.max(82, Math.min(100, width * 0.26)) : Math.min(156, width * 0.24);
  const cardH = cardW * 1.42;
  const spread = compact ? 60 : 76; // tổng góc xòe (độ)
  const half = ((spread / 2) * Math.PI) / 180;
  const lift = compact ? 24 : 40;
  // Bán kính từ tâm xoay (dưới xấp thẻ) tới mép trên thẻ, sao cho góc ngoài cùng của thẻ biên
  // (kể cả khi được chọn và nhô lên) vẫn nằm trong khung.
  const room = width / 2 - (cardW / 2) * Math.cos(half) - lift * 1.4 * Math.sin(half) - 6;
  const reach = Math.max(cardH * 1.12, room / Math.sin(half));
  const pivot = reach - cardH;
  const drop = reach * (1 - Math.cos(half));
  return { cardW, cardH, spread, pivot, lift, height: Math.ceil(cardH + drop + lift + cardW * 0.45) };
}

export default function ServiceFan({ isVi }) {
  const reduce = useReducedMotion();
  const stageRef = useRef(null);
  const cardRefs = useRef([]);
  const [width, setWidth] = useState(640);
  const [entered, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState(null);
  const [settled, setSettled] = useState(false);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const open = entered || Boolean(reduce);

  // Trễ nhịp từng thẻ chỉ dùng cho lần xòe đầu tiên.
  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => setSettled(true), 1100);
    return () => clearTimeout(t);
  }, [open]);

  const g = geometry(width);
  const n = services.length;
  const step = g.spread / (n - 1);
  const service = getServiceContent(services[active], isVi);
  const group = serviceGroups[GROUP_OF[services[active].slug]];

  const select = (i) => setActive((i + n) % n);
  const onKeyDown = (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = (active + (event.key === "ArrowRight" ? 1 : -1) + n) % n;
    select(next);
    cardRefs.current[next]?.focus();
  };

  return (
    <div className="svc-fan">
      <motion.div
        ref={stageRef}
        className="svc-fan__stage"
        style={{ height: g.height }}
        viewport={{ once: true, amount: 0.35 }}
        onViewportEnter={() => setOpen(true)}
        role="tablist"
        aria-label={isVi ? "9 dịch vụ của FACS" : "FACS's 9 services"}
        onKeyDown={onKeyDown}
      >
        <span className="svc-fan__halo" aria-hidden="true" />
        {services.map((item, i) => {
          const Icon = item.icon;
          const content = getServiceContent(item, isVi);
          const angle = open ? -g.spread / 2 + i * step : JITTER[i];
          const rad = (angle * Math.PI) / 180;
          const isActive = open && i === active;
          const raise = isActive ? g.lift : open && hover === i ? g.lift * 0.4 : 0;
          return (
            <motion.button
              key={item.slug}
              ref={(el) => (cardRefs.current[i] = el)}
              type="button"
              role="tab"
              aria-selected={i === active}
              tabIndex={i === active ? 0 : -1}
              className={`svc-fan__card svc-fan__card--g${GROUP_OF[item.slug]}${isActive ? " is-active" : ""}`}
              style={{
                width: g.cardW,
                height: g.cardH,
                marginLeft: -g.cardW / 2,
                top: g.lift + 6,
                transformOrigin: `50% ${g.cardH + g.pivot}px`,
                zIndex: isActive ? 30 : hover === i ? 20 : i + 1,
              }}
              initial={false}
              animate={{
                rotate: angle,
                x: Math.sin(rad) * raise,
                y: -Math.cos(rad) * raise + (open ? 0 : i * -1.5),
                scale: isActive ? 1.06 : 1,
              }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 140, damping: 17, mass: 0.9, delay: open && !settled ? i * 0.045 : 0 }}
              onClick={() => select(i)}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover((h) => (h === i ? null : h))}
            >
              <span className="svc-fan__index" aria-hidden="true"><Icon size={g.cardW < 110 ? 16 : 20} strokeWidth={1.9} /></span>
              <span className="svc-fan__title">{content.title}</span>
              <span className="svc-fan__mark" aria-hidden="true"><Icon size={g.cardW < 110 ? 30 : 44} strokeWidth={1.2} /></span>
            </motion.button>
          );
        })}
      </motion.div>

      <div className="svc-fan__panel site-card" role="tabpanel" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={service.slug}
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -10 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={`svc-fan__group svc-fan__group--g${GROUP_OF[service.slug]}`}>{isVi ? group.titleVi : group.title}</div>
            <h3 className="svc-fan__heading">{service.title}</h3>
            <p className="svc-fan__desc">{service.desc}</p>
            <ul className="svc-fan__points">
              {service.details.map((point) => (
                <li key={point}><Check size={16} strokeWidth={2.4} aria-hidden="true" />{point}</li>
              ))}
            </ul>
            <div className="svc-fan__foot">
              <Link to={`/services/${service.slug}`} className="site-more">
                {isVi ? "Tìm hiểu thêm" : "Learn More"}<ArrowRight size={16} />
              </Link>
              <span className="svc-fan__count" aria-hidden="true">{active + 1}/{n}</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
