/**
 * Uno script bloccato parte a pagina pronta: DOMContentLoaded e load sono già passati e chi li aspetta non girerebbe mai.
 * Finché ci sono script riattivati da eseguire, le registrazioni fatte da loro (e solo da loro) per un evento già passato
 * vengono raccolte e chiamate una volta, quando tutti gli script in coda sono pronti.
 *
 * Non si rilancia nessun evento: i gestori della pagina già scattati non girano di nuovo. Chi ha registrato si riconosce da
 * document.currentScript, quindi restano fuori i moduli ES e il codice che si registra da un timer o da una promessa.
 */

type Listener = EventListenerOrEventListenerObject | null;
interface JQuery {
  event?: { add?: (...args: unknown[]) => unknown };
  Event?: new (type: string, props?: object) => unknown;
}
type Win = Window & typeof globalThis & { jQuery?: JQuery };
interface Late {
  type: string;
  target: EventTarget;
  key: unknown;
  run: () => void;
}

const DCL = 'DOMContentLoaded';

export class LateEvents {
  private scripts = new WeakSet<Element>();
  /** Script ancora attesi prima di chiamare i gestori; `live` conta anche quelli che hanno superato il tempo massimo. */
  private waiting = 0;
  private live = 0;
  private list: Late[] = [];
  private undo: (() => void)[] = [];
  private jq: JQuery | null = null;
  private onload: unknown = null;
  private running = false;
  private seen: Record<string, boolean> = {};
  private doc: Document;
  private win: Win | null;

  constructor(doc: Document) {
    this.doc = doc;
    this.win = doc.defaultView as Win | null;
    const mark = (e: Event) => (this.seen[e.type] = true);
    doc.addEventListener(DCL, mark, { capture: true, once: true });
    this.win?.addEventListener('load', mark, { capture: true, once: true });
  }

  /** Prima di inserire uno script riattivato. */
  begin(script: HTMLScriptElement): void {
    this.scripts.add(script);
    this.waiting++;
    this.live++;
    this.install();
  }

  /** Lo script è stato eseguito, o si è smesso di aspettarlo. */
  ready(): void {
    this.waiting--;
    this.schedule();
  }

  /** Lo script non eseguirà più niente di sincrono. */
  end(): void {
    this.live--;
    this.schedule();
  }

  private passed(type: string): boolean {
    if (this.seen[type]) return true;
    const t = this.win?.performance?.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (t) return (type === 'load' ? t.loadEventStart : t.domContentLoadedEventStart) > 0;
    return this.doc.readyState === 'complete';
  }

  private ours(): boolean {
    const s = this.doc.currentScript;
    return this.running || (!!s && this.scripts.has(s));
  }

  /** true se il gestore va chiamato da qui perché il suo evento è già passato. */
  private late(target: unknown, type: string): boolean {
    const known = type === 'load' ? target === this.win : type === DCL && (target === this.win || target === this.doc);
    return known && this.ours() && this.passed(type);
  }

  private push(type: string, target: EventTarget, key: unknown, run: () => void): void {
    if (this.list.some((l) => l.type === type && l.target === target && l.key === key)) return;
    this.list.push({ type, target, key, run });
    this.schedule();
  }

  private event(type: string, target: EventTarget): Event {
    const e = new Event(type);
    for (const [k, value] of [['target', this.doc], ['currentTarget', target]] as const) Object.defineProperty(e, k, { value });
    return e;
  }

  private schedule(): void {
    if (this.waiting <= 0) setTimeout(() => this.flush());
  }

  private flush(): void {
    if (this.waiting > 0 || this.running) return;
    this.running = true;
    // Un gestore di DOMContentLoaded può registrarne uno di load: si continua finché ce ne sono, nell'ordine degli eventi.
    while (this.list.length) {
      const i = Math.max(0, this.list.findIndex((l) => l.type === DCL));
      const [l] = this.list.splice(i, 1);
      try {
        l!.run();
      } catch (e) {
        setTimeout(() => {
          throw e;
        });
      }
    }
    this.running = false;
    if (this.live <= 0) this.uninstall();
  }

  private install(): void {
    const w = this.win;
    if (!w) return;
    if (!this.undo.length) {
      this.onload = null;
      this.listen(w);
      this.listen(this.doc);
      this.onloadProperty(w);
    }
    this.jquery(w);
  }

  private uninstall(): void {
    for (const f of this.undo.splice(0)) f();
    this.jq = null;
  }

  /** Sostituisce una proprietà e prepara il ripristino, che non tocca un valore messo nel frattempo da altri. */
  private swap(o: object, name: string, next: PropertyDescriptor): void {
    const old = Object.getOwnPropertyDescriptor(o, name);
    if (old && !old.configurable) return;
    Object.defineProperty(o, name, { ...next, configurable: true, enumerable: old?.enumerable ?? true });
    this.undo.push(() => {
      const now = Object.getOwnPropertyDescriptor(o, name);
      if (!now || now.value !== next.value || now.set !== next.set) return;
      if (old) Object.defineProperty(o, name, old);
      else delete (o as Record<string, unknown>)[name];
    });
  }

  private listen(target: Window | Document): void {
    const self = this;
    const original = target.addEventListener as (...a: unknown[]) => void;
    this.swap(target, 'addEventListener', {
      writable: true,
      value: function (this: EventTarget | undefined, type: string, fn: Listener, options?: AddEventListenerOptions | boolean) {
        const on = this ?? target;
        if (!fn || !self.late(on, String(type))) return original.apply(on, arguments as unknown as unknown[]);
        const signal = typeof options === 'object' ? options?.signal : undefined;
        self.push(String(type), on, fn, () => {
          if (signal?.aborted) return;
          if (typeof fn === 'function') fn.call(on, self.event(type, on));
          else fn.handleEvent(self.event(type, on));
        });
      },
    });
  }

  /**
   * `window.onload = f` a pagina caricata. A questi script la proprietà risulta vuota: con il classico
   * `var prima = window.onload; window.onload = function () { prima(); mia(); }` il gestore già scattato girerebbe due volte.
   */
  private onloadProperty(w: Win): void {
    const old = Object.getOwnPropertyDescriptor(w, 'onload');
    if (!old?.get || !old.set) return;
    const self = this;
    this.swap(w, 'onload', {
      get: () => (self.late(w, 'load') ? self.onload : old.get!.call(w)),
      set(fn: unknown) {
        if (!self.late(w, 'load')) return void old.set!.call(w, fn);
        self.onload = typeof fn === 'function' ? fn : null;
        self.push('load', w, 'onload', () => {
          const f = self.onload as ((e: Event) => void) | null;
          self.onload = null;
          f?.call(w, self.event('load', w));
        });
      },
    });
  }

  /** jQuery registra sull'elemento un solo gestore per evento: il secondo `$(window).on('load')` non passa da addEventListener. */
  private jquery(w: Win): void {
    const jq = w.jQuery;
    const add = jq?.event?.add;
    if (!jq || !add || jq === this.jq) return;
    this.jq = jq;
    const self = this;
    this.swap(jq.event!, 'add', {
      writable: true,
      value: function (this: unknown, elem: EventTarget, types: unknown, fn: unknown, data?: unknown, ...rest: unknown[]) {
        if (typeof types !== 'string' || typeof fn !== 'function') return add.call(this, elem, types, fn, data, ...rest);
        const [now, later]: string[][] = [[], []];
        for (const t of types.split(/\s+/).filter(Boolean)) (self.late(elem, t.split('.')[0]!) ? now : later)!.push(t);
        for (const t of now!) {
          const type = t.split('.')[0]!;
          self.push(type, elem, fn, () => {
            const native = self.event(type, elem);
            fn.call(elem, jq.Event ? new jq.Event(type, { target: self.doc, currentTarget: elem, data }) : native);
          });
        }
        if (later!.length || !now!.length) return add.call(this, elem, now!.length ? later!.join(' ') : types, fn, data, ...rest);
      },
    });
  }
}
