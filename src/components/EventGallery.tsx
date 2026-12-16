import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { BufferGeometry, NormalBufferAttributes } from "three";

export type GalleryEvent = {
  title: string;
  type: string;
  year: string;
  date: string;
  format: string;
  audience: string;
  text: string;
  tags: string[];
  href?: string;
  image?: string;
  images?: string[];
  aspect?: number;
  tone?: string;
};
type Rect = { x: number; y: number; w: number; h: number };
type Pose = { th: number; r: number; yaw: number; y: number; pitch: number };
type SceneApi = {
  step: (d: number) => void;
  back: () => void;
  show: (i: number) => void;
  pause: (p: boolean) => void;
};

// Room measurements, in metres (the ring's centre is the origin).
const R = 18,
  RIN = 12.2,
  H = 6.2,
  PW = 2,
  PY = 2.45,
  OUT = 36,
  INN = 24,
  STEP = (2 * Math.PI) / OUT;
const TYPE_ASPECT = 567 / 763;
const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ms = (d: number) => (still() ? 0 : d);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: (px: number) => string,
  px: number,
  max: number,
) {
  let s = px;
  ctx.font = font(s);
  while (s > 18 && ctx.measureText(text).width > max) {
    s -= 2;
    ctx.font = font(s);
  }
}

/** A typographic poster for an event that has no picture yet. */
function typePoster(e: GalleryEvent) {
  const c = document.createElement("canvas");
  c.width = 600;
  c.height = Math.round(600 / TYPE_ASPECT);
  const g = c.getContext("2d");
  if (!g) return c;
  g.fillStyle = e.tone ?? "#3A3550";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "rgba(255,249,236,.1)";
  g.beginPath();
  g.arc(470, 250, 230, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(120, 620, 130, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#FFF9EC";
  g.font = '500 20px "DM Mono", monospace';
  g.fillText("ACM AMRITAPURI", 44, 72);
  g.textAlign = "right";
  g.fillText(e.year, 556, 72);
  g.textAlign = "left";
  const words = e.title.toUpperCase().split(" ");
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), "");
  fitFont(g, longest, (px) => `600 ${px}px "Oswald", "Arial Narrow", sans-serif`, 132, 512);
  const size = parseInt(g.font.match(/(\d+)px/)?.[1] ?? "100", 10);
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && g.measureText(`${last} ${w}`).width <= 512)
      lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
  }
  lines.forEach((l, i) => g.fillText(l, 44, 600 - (lines.length - 1 - i) * size * 0.98));
  g.font = 'italic 400 30px "Newsreader", Georgia, serif';
  g.fillText(e.type, 44, 672);
  g.globalAlpha = 0.75;
  g.font = '400 19px "DM Mono", monospace';
  g.fillText(e.date.toUpperCase(), 44, 724);
  g.globalAlpha = 1;
  return c;
}

export function EventGallery({ events }: { events: GalleryEvent[] }) {
  const n = events.length;
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLElement>(null);
  const imgBox = useRef<HTMLDivElement>(null);
  const flyer = useRef<HTMLImageElement>(null);
  const flyFrom = useRef<Rect | null>(null);
  const api = useRef<SceneApi | null>(null);
  const openRef = useRef<(i: number, from: Rect | null) => void>(() => {});
  const viewRef = useRef("gallery");
  const [imgs, setImgs] = useState<string[]>(() => events.map((e) => e.image ?? ""));
  const [view, setView] = useState<"gallery" | "page" | "list">("gallery");
  const [cur, setCur] = useState(0);
  const [seq, setSeq] = useState(0);
  const [ready, setReady] = useState(false);
  const [focused, setFocused] = useState(false);
  const [landed, setLanded] = useState(true);
  const [details, setDetails] = useState(true);

  const openEvent = (i: number, from: Rect | null) => {
    flyFrom.current = from;
    setCur(i);
    setLanded(false);
    setDetails(false);
    setView("page");
    setSeq((s) => s + 1);
  };
  openRef.current = openEvent;
  const toGallery = (i?: number) => {
    setView("gallery");
    if (i !== undefined) api.current?.show(i);
  };
  const fromEl = (el: Element | null): Rect | null => {
    const rb = root.current?.getBoundingClientRect();
    if (!el || !rb) return null;
    const b = el.getBoundingClientRect();
    return { x: b.left - rb.left, y: b.top - rb.top, w: b.width, h: b.height };
  };

  useEffect(() => {
    viewRef.current = view;
    api.current?.pause(view !== "gallery");
  }, [view]);

  // Fly the picture from where it was clicked into its place on the event page.
  useLayoutEffect(() => {
    if (view !== "page") return;
    if (pageRef.current) pageRef.current.scrollTop = 0;
    const from = flyFrom.current;
    flyFrom.current = null;
    const t = setTimeout(() => setDetails(true), from ? ms(1000) : 0);
    const fl = flyer.current,
      to = fromEl(imgBox.current);
    if (!from || !fl || !to || still()) {
      setLanded(true);
      return () => clearTimeout(t);
    }
    Object.assign(fl.style, {
      display: "block",
      left: `${to.x}px`,
      top: `${to.y}px`,
      width: `${to.w}px`,
      height: `${to.h}px`,
    });
    const a = fl.animate(
      [
        {
          transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.w / to.w}, ${from.h / to.h})`,
        },
        { transform: "none" },
      ],
      { duration: 300, easing: "cubic-bezier(.25,.75,.25,1)" },
    );
    a.onfinish = () => {
      fl.style.display = "none";
      setLanded(true);
    };
    return () => {
      clearTimeout(t);
      a.cancel();
      fl.style.display = "none";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seq]);

  // The 3D passage.
  useEffect(() => {
    const el = root.current,
      host = stage.current;
    if (!el || !host) return;
    let dead = false;
    let cleanup = () => {};
    (async () => {
      const THREE = await import("three");
      const faces = [
        '500 58px "Newsreader"',
        'italic 400 54px "Newsreader"',
        '400 30px "DM Mono"',
        '500 20px "DM Mono"',
        '600 100px "Oswald"',
      ];
      await Promise.race([
        Promise.all(faces.map((f) => document.fonts.load(f))),
        new Promise((r) => setTimeout(r, 2500)),
      ]).catch(() => {});
      if (dead) return;

      const posters = events.map((e) => (e.image ? null : typePoster(e)));
      setImgs(events.map((e, i) => e.image ?? posters[i]?.toDataURL("image/jpeg", 0.9) ?? ""));

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NoToneMapping;
      host.prepend(renderer.domElement);
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#030b13");
      scene.fog = new THREE.Fog("#030b13", 10, 46);
      const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 100);
      const disposables: { dispose: () => void }[] = [];
      const keep = <T extends { dispose: () => void }>(x: T) => {
        disposables.push(x);
        return x;
      };
      const maxAniso = renderer.capabilities.getMaxAnisotropy();

      const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const g = c.getContext("2d");
        if (g) draw(g);
        const t = keep(new THREE.CanvasTexture(c));
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      const galleryWall = () =>
        canvasTex(4, 256, (g) => {
          const gr = g.createLinearGradient(0, 0, 0, 256);
          gr.addColorStop(0, "#111a22");
          gr.addColorStop(0.2, "#0b1219");
          gr.addColorStop(0.75, "#0b1219");
          gr.addColorStop(1, "#101923");
          g.fillStyle = gr;
          g.fillRect(0, 0, 4, 256);
        });
      const rGrad = (size: number, r0: number, stops: [number, string][]) =>
        canvasTex(size, size, (g) => {
          const gr = g.createRadialGradient(size / 2, size / 2, r0, size / 2, size / 2, size / 2);
          stops.forEach(([o, c]) => gr.addColorStop(o, c));
          g.fillStyle = gr;
          g.fillRect(0, 0, size, size);
        });
      const floorTexture = (() => {
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = 1024;
        const context = canvas.getContext("2d");
        if (context) {
          context.fillStyle = "#f6f3ed";
          context.fillRect(0, 0, 1024, 1024);
        }
        const texture = keep(new THREE.CanvasTexture(canvas));
        texture.colorSpace = THREE.SRGBColorSpace;
        const marble = `
          <svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
            <defs>
              <filter id="cloud" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
                <feTurbulence type="fractalNoise" baseFrequency=".006 .012" numOctaves="4" seed="18" result="noise"/>
                <feColorMatrix in="noise" type="saturate" values="0" result="mono"/>
                <feComponentTransfer in="mono">
                  <feFuncR type="table" tableValues=".43 .55 .66 .76 .86 .94 1 .98 .9 .79 .67"/>
                  <feFuncG type="table" tableValues=".43 .55 .66 .76 .86 .94 1 .98 .9 .79 .67"/>
                  <feFuncB type="table" tableValues=".43 .55 .66 .76 .86 .94 1 .98 .9 .79 .67"/>
                </feComponentTransfer>
              </filter>
              <filter id="softVeins" x="-6%" y="-6%" width="112%" height="112%">
                <feTurbulence type="fractalNoise" baseFrequency=".009 .017" numOctaves="3" seed="7" result="warp"/>
                <feDisplacementMap in="SourceGraphic" in2="warp" scale="34" xChannelSelector="R" yChannelSelector="G"/>
                <feGaussianBlur stdDeviation=".6"/>
              </filter>
              <filter id="mineralBlur" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="12"/>
              </filter>
            </defs>
            <rect width="1024" height="1024" fill="#f7f5ef"/>
            <rect width="1024" height="1024" filter="url(#cloud)" opacity=".62"/>
            <g fill="#aaa69e" opacity=".18">
              <path d="M40 120 C125 65 194 115 235 170 C281 230 235 275 171 292 C95 313 35 274 10 222 C-8 182 4 145 40 120Z"/>
              <path d="M337 74 C404 27 495 42 528 95 C560 145 520 184 452 195 C384 205 315 177 304 132 C297 109 311 91 337 74Z"/>
              <path d="M673 119 C745 73 829 87 864 136 C899 185 869 218 808 236 C737 256 675 229 654 186 C640 157 648 135 673 119Z"/>
              <path d="M95 398 C160 348 244 367 273 420 C300 469 273 518 212 537 C146 557 82 526 68 476 C60 446 70 417 95 398Z"/>
              <path d="M432 347 C494 302 572 316 602 365 C635 418 603 461 541 480 C475 499 414 472 401 426 C393 395 405 367 432 347Z"/>
              <path d="M767 390 C825 347 906 361 930 408 C957 460 926 500 871 519 C811 538 752 510 738 467 C728 438 742 408 767 390Z"/>
              <path d="M272 694 C339 643 417 661 449 711 C482 762 451 806 390 829 C327 852 264 820 249 774 C239 744 247 713 272 694Z"/>
              <path d="M603 697 C662 649 748 665 774 715 C801 767 775 806 713 826 C649 846 590 817 575 771 C566 744 580 715 603 697Z"/>
              <path d="M56 856 C120 812 199 825 226 876 C254 927 224 972 165 989 C102 1007 42 979 29 934 C20 903 31 875 56 856Z"/>
              <path d="M810 856 C873 810 950 827 980 877 C1008 925 979 969 917 990 C854 1010 793 978 780 934 C770 904 784 875 810 856Z"/>
              <path d="M520 91 C577 55 642 72 660 111 C679 150 651 181 603 191 C559 200 513 179 503 145 C496 123 501 103 520 91Z"/>
              <path d="M91 724 C145 681 212 690 239 730 C264 767 243 804 196 821 C148 838 94 816 81 781 C73 758 75 738 91 724Z"/>
              <path d="M703 877 C742 846 794 849 819 879 C842 907 828 941 792 956 C751 972 710 953 697 928 C687 907 688 889 703 877Z"/>
            </g>
            <g fill="none" stroke="#77746f" stroke-linecap="round" stroke-linejoin="round" filter="url(#softVeins)">
              <g stroke-width="3.2" stroke-opacity=".23">
                <path d="M-40 150 C65 185 90 255 188 268 C286 281 320 203 407 232 C490 259 486 355 601 344 C716 333 754 255 843 283 C906 303 945 390 1065 362"/>
                <path d="M70 525 C164 468 219 496 287 542 C361 591 397 647 497 623 C598 599 627 510 734 527 C846 545 861 638 982 663"/>
                <path d="M-22 825 C92 774 153 809 244 852 C340 897 389 943 496 906 C594 872 641 799 731 823 C826 848 889 940 1054 905"/>
                <path d="M254 -30 C223 83 307 135 349 213 C395 299 373 355 312 421 C251 486 248 553 319 617 C389 680 476 716 477 805 C478 891 418 940 399 1055"/>
                <path d="M758 -25 C706 77 735 145 803 211 C871 278 890 335 836 406 C782 477 731 516 775 596 C821 678 915 712 926 801 C936 883 880 953 846 1050"/>
              </g>
              <g stroke-width="1.7" stroke-opacity=".42">
                <path d="M188 268 C169 328 113 347 81 393 C52 436 63 475 104 501"/>
                <path d="M287 542 C252 589 208 606 192 653 C176 702 201 739 251 759"/>
                <path d="M497 623 C531 673 584 697 591 743 C598 783 573 817 538 840"/>
                <path d="M734 527 C699 470 694 422 723 382 C750 343 800 336 843 352"/>
                <path d="M244 852 C228 790 274 744 326 721 C374 700 402 663 397 623"/>
                <path d="M836 406 C888 430 930 421 965 393 C991 373 1007 343 1026 322"/>
                <path d="M349 213 C405 181 462 178 508 204 C547 226 562 267 555 309"/>
                <path d="M803 211 C750 241 702 255 654 239 C612 225 588 190 590 151"/>
                <path d="M-15 345 C60 321 97 352 129 386 C163 423 198 444 235 435 C270 427 297 393 338 386"/>
                <path d="M105 615 C155 573 196 564 239 581 C278 596 308 632 351 641 C393 650 421 635 452 604"/>
                <path d="M380 504 C423 461 468 450 507 469 C546 488 559 525 599 541 C636 555 669 544 704 512"/>
                <path d="M555 879 C608 831 651 825 693 848 C728 868 750 900 796 906 C841 912 873 890 903 857"/>
                <path d="M902 547 C940 520 981 519 1045 554 M36 714 C80 685 117 687 149 710 C181 733 201 763 238 767"/>
                <path d="M640 60 C684 97 699 131 690 165 C682 197 654 217 622 228 M474 760 C517 782 544 812 544 845 C543 876 527 898 501 922"/>
              </g>
              <g stroke-width=".9" stroke-opacity=".4">
                <path d="M104 501 C133 519 150 540 162 572 M251 759 C296 771 326 800 331 833"/>
                <path d="M591 743 C633 724 665 725 699 744 M538 840 C501 863 478 886 470 918"/>
                <path d="M843 352 C866 322 887 303 919 294 M555 309 C520 340 500 371 497 404"/>
                <path d="M104 501 C82 526 70 554 81 583 C91 610 114 627 132 650 M162 572 C151 601 154 627 173 649"/>
                <path d="M239 581 C224 550 230 519 253 491 C276 465 308 455 333 430 M351 641 C371 667 376 695 361 721"/>
                <path d="M452 604 C466 579 469 553 455 530 C442 508 421 497 403 481 M507 469 C525 449 534 423 528 397"/>
                <path d="M704 512 C719 488 740 470 769 461 C797 452 819 457 842 472 M723 382 C700 360 672 350 641 354"/>
                <path d="M965 393 C940 368 933 340 944 311 C955 284 978 268 1002 251 M919 294 C930 268 926 244 910 224"/>
                <path d="M149 710 C136 683 137 658 151 638 C165 618 184 609 205 600 M238 767 C262 789 276 815 271 842"/>
                <path d="M326 721 C311 694 308 669 324 645 C340 620 365 608 397 603 M397 623 C418 594 426 565 417 538"/>
                <path d="M699 744 C715 718 740 700 770 696 C800 693 827 704 848 722 M693 848 C682 878 685 903 703 923"/>
                <path d="M796 906 C812 936 836 954 868 960 C897 965 922 956 945 939 M903 857 C926 835 954 827 984 834"/>
                <path d="M622 228 C597 247 583 272 585 297 C588 322 604 340 627 351 M654 239 C636 267 634 291 649 312"/>
                <path d="M338 386 C358 363 371 337 369 310 C367 285 356 264 339 247 M235 435 C220 461 217 486 230 508"/>
                <path d="M501 922 C478 947 467 975 470 1006 M470 918 C442 937 423 962 419 989"/>
                <path d="M331 833 C354 857 363 884 358 911 C354 935 340 954 321 971 M699 744 C680 765 670 790 675 814"/>
                <path d="M81 393 C101 372 108 346 102 320 C96 296 79 279 57 268 M129 386 C143 357 166 340 193 334"/>
              </g>
            </g>
          </svg>`;
        const image = new Image();
        image.onload = () => {
          if (dead || !context) return;
          context.drawImage(image, 0, 0, 1024, 1024);
          texture.needsUpdate = true;
        };
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(marble)}`;
        return texture;
      })();
      const basic = (o: ConstructorParameters<typeof THREE.MeshBasicMaterial>[0]) =>
        keep(new THREE.MeshBasicMaterial(o));
      const add = (
        geo: BufferGeometry<NormalBufferAttributes>,
        mat: InstanceType<typeof THREE.Material>,
        parent: InstanceType<typeof THREE.Object3D> = scene,
      ) => {
        const m = new THREE.Mesh(keep(geo), mat);
        parent.add(m);
        return m;
      };

      // A patterned, paneled gallery shell and a warm stone floor.
      const wallMat = basic({ side: THREE.BackSide, map: galleryWall() });
      add(new THREE.CylinderGeometry(R, R, H, 160, 1, true), wallMat).position.y = H / 2;
      add(
        new THREE.CylinderGeometry(RIN, RIN, H, 120, 1, true),
        basic({ map: galleryWall() }),
      ).position.y = H / 2;
      add(new THREE.CircleGeometry(R, 160), basic({ map: floorTexture })).rotation.x = -Math.PI / 2;
      const ceil = add(
        new THREE.CircleGeometry(R, 160),
        basic({ color: "#030b13", side: THREE.BackSide }),
      );
      ceil.rotation.x = -Math.PI / 2;
      ceil.position.y = H;

      // Pictures.
      let pending = 0,
        started = false;
      const start = () => {
        if (started || dead) return;
        started = true;
        const w = walk(D());
        glide = {
          from: { ...w, th: w.th + 0.16, r: w.r - 0.35 },
          to: w,
          t0: performance.now(),
          dur: ms(1400),
          intro: true,
          then: "walk",
        };
        setReady(true);
      };
      const loader = new THREE.TextureLoader();
      const heights = events.map((e) => PW / (e.image ? (e.aspect ?? TYPE_ASPECT) : TYPE_ASPECT));
      const printMats = events.map((e, i) => {
        let t: InstanceType<typeof THREE.Texture>;
        const p = posters[i];
        if (e.image) {
          pending++;
          t = keep(
            loader.load(
              e.image,
              () => {
                if (--pending === 0) start();
              },
              undefined,
              () => {
                if (--pending === 0) start();
              },
            ),
          );
        } else t = keep(new THREE.CanvasTexture(p ?? document.createElement("canvas")));
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = maxAniso;
        return basic({ map: t });
      });
      const labelMats = events.map((e) =>
        basic({
          map: canvasTex(640, 260, (g) => {
            const plate = g.createLinearGradient(0, 0, 0, 260);
            plate.addColorStop(0, "#efb64f");
            plate.addColorStop(0.55, "#d39a34");
            plate.addColorStop(1, "#b77a1f");
            g.fillStyle = plate;
            g.fillRect(0, 0, 640, 260);
            g.strokeStyle = "rgba(255,248,225,.92)";
            g.lineWidth = 5;
            g.strokeRect(8, 8, 624, 244);
            g.strokeStyle = "rgba(255,255,255,.78)";
            g.lineWidth = 2;
            g.strokeRect(17, 17, 606, 226);
            g.fillStyle = "#ffffff";
            g.shadowColor = "rgba(70,42,10,.45)";
            g.shadowBlur = 3;
            fitFont(g, e.title, (px) => `700 ${px}px "Newsreader", Georgia, serif`, 38, 580);
            g.fillText(e.title, 30, 82);
            g.shadowBlur = 2;
            fitFont(g, e.type, (px) => `italic 700 ${px}px "Newsreader", Georgia, serif`, 34, 580);
            g.fillText(e.type, 30, 147);
            g.globalAlpha = 0.82;
            g.font = '400 25px "DM Mono", monospace';
            g.fillText(`${e.year} · EVENT`, 30, 210);
          }),
        }),
      );
      const haloMat = basic({
        transparent: true,
        depthWrite: false,
        map: rGrad(256, 0, [
          [0, "rgba(255,190,95,.26)"],
          [0.22, "rgba(255,190,95,.16)"],
          [1, "rgba(255,190,95,0)"],
        ]),
      });
      const shadowMat = basic({
        transparent: true,
        depthWrite: false,
        map: rGrad(256, 0, [
          [0, "rgba(129,89,41,.2)"],
          [0.25, "rgba(129,89,41,.14)"],
          [1, "rgba(129,89,41,0)"],
        ]),
      });
      const frameMat = basic({ color: "#D3AA72" });
      const prints: InstanceType<typeof THREE.Mesh>[] = [];
      const hang = (
        angle: number,
        outer: boolean,
        ei: number,
        photoMat = printMats[ei],
        photoAspect = events[ei]?.aspect ?? TYPE_ASPECT,
      ) => {
        const ph = PW / photoAspect,
          pm = photoMat,
          lm = labelMats[ei];
        if (!pm || !lm) return;
        const grp = new THREE.Group();
        const rad = outer ? R - 0.02 : RIN + 0.02;
        grp.position.set(rad * Math.cos(angle), 0, rad * Math.sin(angle));
        if (outer) grp.lookAt(0, 0, 0);
        else grp.lookAt(grp.position.x * 2, 0, grp.position.z * 2);
        add(new THREE.PlaneGeometry(2.1 * PW, 1.75 * ph), haloMat, grp).position.set(
          0,
          PY + 0.05,
          0.005,
        );
        add(new THREE.PlaneGeometry(1.25 * PW, 1.18 * ph), shadowMat, grp).position.set(
          0.05,
          PY - 0.06,
          0.01,
        );
        add(new THREE.BoxGeometry(PW + 0.07, ph + 0.07, 0.06), frameMat, grp).position.set(
          0,
          PY,
          0.045,
        );
        const p = add(new THREE.PlaneGeometry(PW, ph), pm, grp);
        p.position.set(0, PY, 0.077);
        p.userData = { ei, angle, outer, ph };
        prints.push(p);
        add(new THREE.PlaneGeometry(0.92, (0.92 * 260) / 640), lm, grp).position.set(
          -PW / 2 + 0.46,
          PY - ph / 2 - 0.42,
          0.02,
        );

        scene.add(grp);
      };
      for (let s = 0; s < OUT; s++) hang(s * STEP, true, s % n);
      for (let k = 0; k < INN; k++) {
        hang(((k + 0.5) * 2 * Math.PI) / INN, false, (k + 4) % n);
      }
      scene.updateMatrixWorld(true);

      // Camera.
      let W = 1,
        Hh = 1,
        small = false,
        portrait = false;
      const D = () => (small && portrait ? 0.14 + 0.9 * STEP : 0.14);
      const walk = (th: number): Pose =>
        small && portrait
          ? { th, r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 }
          : { th, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };
      const focusPose = (p: InstanceType<typeof THREE.Mesh>, th: number): Pose => {
        const d = small && portrait ? 5.2 : 4.26,
          y = PY - (small && portrait ? 1.05 : 0.52);
        const a =
          (p.userData["angle"] as number) +
          2 * Math.PI * Math.round((th - (p.userData["angle"] as number)) / (2 * Math.PI));
        return p.userData["outer"]
          ? { th: a, r: R - d, yaw: Math.PI / 2, y, pitch: 0 }
          : { th: a, r: RIN + d, yaw: -Math.PI / 2, y, pitch: 0 };
      };
      let pose = walk(D()),
        target = pose.th;
      let mode: "walk" | "focus" = "walk";
      let focusOn: InstanceType<typeof THREE.Mesh> | null = null;
      let glide: {
        from: Pose;
        to: Pose;
        t0: number;
        dur: number;
        intro?: boolean;
        then: "walk" | "focus";
      } | null = null;
      const apply = () => {
        const { th, r, yaw, y, pitch } = pose;
        camera.position.set(r * Math.cos(th), y, r * Math.sin(th));
        const cy = Math.cos(yaw),
          sy = Math.sin(yaw);
        camera.lookAt(
          camera.position.x + cy * Math.sin(th) + sy * Math.cos(th),
          y + pitch,
          camera.position.z - cy * Math.cos(th) + sy * Math.sin(th),
        );
      };
      const hidePill = () => {
        if (pill.current) pill.current.style.opacity = "0";
      };
      const goFocus = (p: InstanceType<typeof THREE.Mesh>) => {
        focusOn = p;
        mode = "focus";
        glide = {
          from: { ...pose },
          to: focusPose(p, pose.th),
          t0: performance.now(),
          dur: ms(950),
          then: "focus",
        };
        setFocused(true);
      };
      const back = () => {
        if (mode !== "focus") return;
        mode = "walk";
        focusOn = null;
        target = pose.th + D();
        glide = {
          from: { ...pose },
          to: walk(target),
          t0: performance.now(),
          dur: ms(950),
          then: "walk",
        };
        setFocused(false);
        hidePill();
      };
      const step = (d: number) => {
        if (mode === "focus") return back();
        if (glide) return;
        target = (Math.round((target - D()) / STEP) - d) * STEP + D();
      };

      let last = performance.now(),
        raf = 0,
        paused = false;
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (paused) return;
        if (glide) {
          const k = glide.dur ? clamp01((now - glide.t0) / glide.dur) : 1;
          const e = (p: number) =>
            glide?.intro ? (k >= 1 ? 1 : 1 - 2 ** (-10 * k)) : 1 - (1 - k) ** p;
          const mix = (a: number, b: number, p: number) => a + (b - a) * e(p);
          const { from: f, to: t } = glide;
          pose = {
            th: mix(f.th, t.th, 4),
            yaw: mix(f.yaw, t.yaw, 2),
            r: mix(f.r, t.r, 3),
            y: mix(f.y, t.y, 3),
            pitch: mix(f.pitch, t.pitch, 3),
          };
          if (k >= 1) {
            if (glide.then === "walk") target = pose.th;
            glide = null;
            if (small && focusOn && pill.current)
              Object.assign(pill.current.style, { opacity: "1", left: "50%", top: "55%" });
          }
        } else if (mode === "walk") {
          const th = still() ? target : pose.th + (target - pose.th) * (1 - Math.exp(-dt / 0.8));
          pose = walk(th);
        }
        apply();
        renderer.render(scene, camera);
      };

      // Input.
      const ray = new THREE.Raycaster(),
        ndc = new THREE.Vector2();
      const pick = (ev: PointerEvent) => {
        const b = host.getBoundingClientRect();
        ndc.set(
          ((ev.clientX - b.left) / b.width) * 2 - 1,
          -((ev.clientY - b.top) / b.height) * 2 + 1,
        );
        ray.setFromCamera(ndc, camera);
        return (ray.intersectObjects(prints, false)[0]?.object ?? null) as InstanceType<
          typeof THREE.Mesh
        > | null;
      };
      const screenRect = (p: InstanceType<typeof THREE.Mesh>): Rect => {
        const ph = p.userData["ph"] as number,
          v = new THREE.Vector3();
        let x0 = Infinity,
          y0 = Infinity,
          x1 = -Infinity,
          y1 = -Infinity;
        for (const [sx, sy] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ] as const) {
          v.set((sx * PW) / 2, (sy * ph) / 2, 0)
            .applyMatrix4(p.matrixWorld)
            .project(camera);
          const x = ((v.x + 1) / 2) * W,
            y = ((1 - v.y) / 2) * Hh;
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
        return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      };
      let down: { x: number; y: number; t0: number; moved: boolean } | null = null;
      const onDown = (ev: PointerEvent) => {
        down = { x: ev.clientX, y: ev.clientY, t0: target, moved: false };
      };
      const onMove = (ev: PointerEvent) => {
        if (down) {
          const dx = ev.clientX - down.x,
            dy = ev.clientY - down.y;
          if (!down.moved && Math.hypot(dx, dy) > 6) {
            down.moved = true;
            host.style.cursor = "grabbing";
            if (mode === "focus") {
              back();
              down = null;
              return;
            }
          }
          if (down.moved && !glide)
            target = down.t0 + (Math.abs(dx) > Math.abs(dy) ? dx : dy) * (small ? 0.0042 : 0.0022);
          return;
        }
        if (ev.pointerType === "touch") return;
        const hit = pick(ev);
        host.style.cursor = hit ? "pointer" : "grab";
        const el = pill.current;
        if (!el || small) return;
        if (hit && hit === focusOn && !glide) {
          const b = el.parentElement?.getBoundingClientRect();
          Object.assign(el.style, {
            opacity: "1",
            left: `${ev.clientX - (b?.left ?? 0)}px`,
            top: `${ev.clientY - (b?.top ?? 0)}px`,
          });
        } else el.style.opacity = "0";
      };
      const onUp = (ev: PointerEvent) => {
        const d = down;
        down = null;
        host.style.cursor = "grab";
        if (!d || d.moved || (ev.target as Element).closest("button, a")) return;
        const hit = pick(ev);
        if (hit && hit === focusOn && mode === "focus") {
          if (!glide) {
            hidePill();
            openRef.current(hit.userData["ei"] as number, screenRect(hit));
          }
        } else if (hit) goFocus(hit);
        else back();
      };
      const onWheel = (ev: WheelEvent) => {
        ev.preventDefault();
        if (mode === "focus") return back();
        if (!glide) target -= ev.deltaY * (ev.deltaMode === 1 ? 33 : 1) * 0.00035;
      };
      const onKey = (ev: KeyboardEvent) => {
        if (viewRef.current !== "gallery") {
          if (ev.key === "Escape") setView("gallery");
          return;
        }
        if (ev.key === "Escape") back();
        else if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
          ev.preventDefault();
          step(1);
        } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
          ev.preventDefault();
          step(-1);
        }
      };
      host.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      host.addEventListener("wheel", onWheel, { passive: false });
      window.addEventListener("keydown", onKey);

      const ro = new ResizeObserver(([e]) => {
        if (!e) return;
        W = Math.max(1, e.contentRect.width);
        Hh = Math.max(1, e.contentRect.height);
        portrait = Hh > W;
        small = W < 820 || (portrait && W < 1100) || (!portrait && Hh <= 500);
        el.toggleAttribute("data-small", small);
        el.toggleAttribute("data-low", !portrait && Hh <= 500);
        el.style.setProperty("--u", small ? "1px" : `${Math.min(W / 1440, Hh / 900)}px`);
        el.style.setProperty("--w", small ? "1px" : `${W / 1440}px`);
        renderer.setSize(W, Hh, false);
        camera.aspect = W / Hh;
        camera.fov = W >= Hh ? 56 : 70;
        camera.updateProjectionMatrix();
        if (!glide && mode === "walk") pose = walk(pose.th);
        else if (!glide && focusOn) pose = focusPose(focusOn, pose.th);
      });
      ro.observe(el);

      api.current = {
        step,
        back,
        pause: (p) => {
          paused = p;
        },
        show: (i) => {
          const copies = prints.filter((p) => p.userData["ei"] === i && p.userData["outer"]);
          const near = (p: InstanceType<typeof THREE.Mesh>) =>
            Math.abs(focusPose(p, pose.th).th - pose.th);
          const p = copies.sort((a, b) => near(a) - near(b))[0];
          if (!p) return;
          if (focusOn !== p) pose = walk(focusPose(p, pose.th).th + D());
          goFocus(p);
        },
      };
      if (pending === 0) start();
      const failsafe = setTimeout(start, 4000);
      raf = requestAnimationFrame(frame);

      cleanup = () => {
        cancelAnimationFrame(raf);
        clearTimeout(failsafe);
        ro.disconnect();
        host.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        host.removeEventListener("wheel", onWheel);
        window.removeEventListener("keydown", onKey);
        disposables.forEach((d) => d.dispose());
        renderer.dispose();
        renderer.domElement.remove();
        api.current = null;
      };
    })();
    return () => {
      dead = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const e = events[cur] ?? events[0]!;
  const more = Array.from({ length: Math.min(4, n - 1) }, (_, k) => (cur + 1 + k) % n);
  const Toggle = () => (
    <div className="eg-toggle eg-mono" role="group" aria-label="View">
      <button
        aria-pressed={view !== "list"}
        onClick={() => toGallery(view === "page" ? cur : undefined)}
      >
        Gallery
      </button>
      <button aria-pressed={view === "list"} onClick={() => setView("list")}>
        List
      </button>
    </div>
  );
  const CardBtn = ({ i }: { i: number }) => {
    const c = events[i]!;
    return (
      <button
        className="eg-card"
        onClick={(ev) => openEvent(i, fromEl(ev.currentTarget.querySelector("img")))}
      >
        <span className="eg-card-img">
          {imgs[i] && <img src={imgs[i]} alt="" loading="lazy" />}
        </span>
        <b>{c.title}</b>
        <i>{c.type}</i>
        <span className="eg-mono">{c.date}</span>
      </button>
    );
  };
  const line = (i: number, text: string) => (
    <span className="eg-mask">
      <span style={{ ["--i" as string]: i }}>{text}</span>
    </span>
  );

  return (
    <div
      ref={root}
      className="eg eg-dark"
      data-view={view}
      data-ready={ready ? "" : undefined}
      data-scene-ready={ready ? "" : undefined}
    >
      <div
        ref={stage}
        className="eg-stage"
        aria-label="Events gallery — scroll or drag to walk round"
      >
        <div className="eg-veil" />
        <div ref={pill} className="eg-pill eg-mono">
          Open the event
        </div>
      </div>

      <div className="eg-gui">
        <Toggle />
        <div className="eg-caption">
          <div className="eg-headrow">
            <h1 className="eg-cond">{line(3, "ACM Events")}</h1>
          </div>
        </div>
      </div>

      <section ref={pageRef} className="eg-page" aria-hidden={view !== "page"}>
        <header className="eg-bar">
          <button className="eg-back eg-mono" onClick={() => toGallery(cur)}>
            ← Back to the gallery
          </button>
          <Toggle />
        </header>
        <div className="eg-wrap">
          <div className="eg-left">
            <div ref={imgBox} className="eg-print" style={{ opacity: landed ? 1 : 0 }}>
              {imgs[cur] && <img src={imgs[cur]} alt={`${e.title} event photo`} />}
            </div>
            <div className="eg-meta eg-mono" style={{ opacity: details ? 1 : 0 }}>
              <span>
                {cur + 1}/{n}
              </span>
              <button onClick={() => toGallery(cur)}>
                <svg viewBox="0 0 24 24">
                  <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5" />
                </svg>
                View on the wall
              </button>
            </div>
          </div>
          <div className="eg-right" style={{ opacity: details ? 1 : 0 }}>
            <p className="eg-mono eg-year">{e.year} · ACM Amritapuri</p>
            <h2 className="eg-cond">{e.title}</h2>
            <p className="eg-artist">{e.type}</p>
            <p className="eg-desc">{e.text}</p>
            <dl className="eg-facts">
              {[
                ["Date", e.date],
                ["Format", e.format],
                ["For", e.audience],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="eg-mono">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {e.href && (
              <a className="eg-cta eg-cond" href={e.href} target="_blank" rel="noreferrer">
                Explore event ↗
              </a>
            )}
          </div>
        </div>
        <div className="eg-band" style={{ opacity: details ? 1 : 0 }}>
          <h3 className="eg-cond">More events</h3>
          <div className="eg-row">
            {more.map((i) => (
              <CardBtn key={i} i={i} />
            ))}
          </div>
        </div>
      </section>

      <section className="eg-list" aria-hidden={view !== "list"}>
        <header className="eg-bar">
          <button className="eg-back eg-mono" onClick={() => toGallery()}>
            ← Back to the gallery
          </button>
          <Toggle />
        </header>
        <h2 className="eg-cond">ACM Events — all {n}</h2>
        <div className="eg-grid">
          {events.map((_, i) => (
            <CardBtn key={i} i={i} />
          ))}
        </div>
      </section>

      <img ref={flyer} className="eg-flyer" src={imgs[cur] || undefined} alt="" />
    </div>
  );
}
