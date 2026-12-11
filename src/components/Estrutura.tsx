import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowRight, ArrowUpRight, Bed, Pause, Play } from "@phosphor-icons/react/dist/ssr";
import { Reveal, container } from "./ui";
import { estrutura, links } from "@/lib/site";
import salao from "@/images/salao-eventos.jpg";
import pista from "@/images/pista-de-danca.jpg";
import churrasqueiraSalao from "@/images/churrasqueira-salao-2.jpg";
import salaoExterno from "@/images/salao-externo.jpg";
import cozinha from "@/images/cozinha.jpg";
import chale from "@/images/chale.jpg";
import ducha from "@/images/ducha-externa.jpg";
import descanso from "@/images/espaco-descanso.jpg";
import suite from "@/images/suite.jpg";
import quarto from "@/images/quarto.jpg";
import piscina from "@/images/piscina.jpg";
import piscinaGramado from "@/images/piscina-gramado.jpg";
import playground from "@/images/playground-areia.jpg";
import areaExterna from "@/images/area-externa.jpg";

// Fotos ficam em src/images (o build gera as versões WebP).
// Vídeos ficam em public/videos, já comprimidos (960px, sem áudio).
type Midia =
  | { tipo: "foto"; foto: StaticImageData; alt: string }
  | { tipo: "video"; src: string; capa: string; alt: string };

const f = (foto: StaticImageData, alt: string): Midia => ({ tipo: "foto", foto, alt });
const v = (nome: string, alt: string): Midia => ({
  tipo: "video",
  src: `/videos/${nome}.mp4`,
  capa: `/videos/${nome}-capa.webp`,
  alt,
});

// Resumo de uma linha e mídias de cada ambiente, na mesma ordem de site.ts.
// A primeira mídia fica grande; as outras vão para a coluna da direita
// (no desktop) ou para o carrossel (no celular).
const extras: { resumo: string; midias: Midia[] }[] = [
  {
    resumo: "Para mais de 1.000 pessoas",
    midias: [
      v("tour-saloes", "Vídeo percorrendo os salões de festa do Rancho Tim"),
      f(salao, "Salão de eventos montado com mesas e cadeiras brancas, aberto para a piscina"),
      f(pista, "Salão de festas com pista de dança iluminada, palco e caixas de som"),
      f(churrasqueiraSalao, "Cozinha do salão com churrasqueira e fogão a lenha de tijolinho, bancada de granito e geladeira"),
      f(salaoExterno, "Salão de madeira com janelas de vidro, visto de fora, com o pátio de cascalho"),
    ],
  },
  {
    resumo: "Cozinha equipada para 30 pessoas",
    midias: [
      v("tour-chale", "Vídeo percorrendo o chalé rústico, a cozinha, a varanda e o playground"),
      f(chale, "Chalé rústico do Rancho Tim, com varanda e mesa de madeira"),
      f(cozinha, "Cozinha do chalé com fogão a lenha, churrasqueira e azulejos decorados"),
      f(ducha, "Ducha na área externa do chalé, com vista para as árvores e o campo"),
      f(descanso, "Varanda envidraçada do chalé com sofás vermelhos"),
    ],
  },
  {
    resumo: "8 camas e colchões extras",
    midias: [
      f(suite, "Suíte com camas de solteiro e banheiro"),
      f(quarto, "Suíte com cama de casal e duas camas de solteiro de madeira"),
    ],
  },
  {
    resumo: "Piscina de 28.000 litros",
    midias: [
      f(piscinaGramado, "Gramado ao lado da piscina, com o salão e as árvores ao fundo"),
      f(piscina, "Piscina do Rancho Tim com palmeiras e a casa ao fundo"),
      f(playground, "Playground infantil com areia, balanço, gangorra e gira-gira"),
      f(areaExterna, "Árvores grandes fazendo sombra no pátio, ao lado do salão"),
    ],
  },
];

// "Suíte 2: 1 cama de casal e 2 camas de solteiro" -> ["Suíte 2", "1 cama de casal e 2 camas de solteiro"]
const dividir = (item: string) => {
  const [nome, ...resto] = item.split(":");
  return [nome.trim(), resto.join(":").trim()] as const;
};

// Lista curta das camas (aparece embaixo das fotos das suítes)
function Camas({ itens }: { itens: string[] }) {
  return (
    <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
      {itens.map((item) => {
        const [nome, camas] = dividir(item);
        return (
          <li key={item} className="flex items-start gap-3 text-[17px] leading-snug md:text-lg">
            <Bed size={24} weight="duotone" aria-hidden="true" className="mt-0.5 shrink-0 text-titulo" />
            <span className="text-texto-suave">
              <strong className="font-semibold text-titulo">{nome}:</strong> {camas}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// Vídeo mudo em loop. Só toca quando o ambiente está escolhido e o vídeo
// aparece na tela; fora disso fica parado (economiza bateria e dados).
// Tem botão de pausar. Com "reduzir movimento" ligado, começa parado.
function Video({ m, ativo }: { m: Extract<Midia, { tipo: "video" }>; ativo: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [visivel, setVisivel] = useState(false);
  // A capa só é baixada quando o vídeo chega perto da tela (o vídeo do
  // desktop fica escondido no celular e não deve gastar dados)
  const [perto, setPerto] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [tocando, setTocando] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPausado(true);
    const el = ref.current!;
    const io = new IntersectionObserver(([e]) => setVisivel(e.isIntersecting), { threshold: 0.4 });
    const capa = new IntersectionObserver(([e]) => e.isIntersecting && setPerto(true), { rootMargin: "400px" });
    io.observe(el);
    capa.observe(el);
    return () => {
      io.disconnect();
      capa.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = ref.current!;
    if (ativo && visivel && !pausado) el.play().catch(() => setPausado(true));
    else el.pause();
  }, [ativo, visivel, pausado]);

  return (
    <>
      <video
        ref={ref}
        src={m.src}
        poster={perto ? m.capa : undefined}
        muted
        loop
        playsInline
        preload="none"
        aria-label={m.alt}
        onPlay={() => setTocando(true)}
        onPause={() => setTocando(false)}
        className="absolute inset-0 size-full bg-escuro-2 object-cover"
      />
      <button
        type="button"
        onClick={() => setPausado((p) => !p)}
        aria-label={tocando ? "Pausar vídeo" : "Tocar vídeo"}
        tabIndex={ativo ? 0 : -1}
        className="absolute bottom-3 left-3 z-10 grid size-11 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-[background-color,scale] duration-150 hover:bg-black/60 active:scale-95"
      >
        {tocando ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
      </button>
    </>
  );
}

function MidiaItem({ m, ativo, sizes }: { m: Midia; ativo: boolean; sizes: string }) {
  if (m.tipo === "video") return <Video m={m} ativo={ativo} />;
  return <Image src={m.foto} alt={ativo ? m.alt : ""} fill sizes={sizes} className="object-cover" />;
}

// Desktop: a primeira mídia fica grande. Com até 2 extras, elas vão para a
// coluna da direita; com 3 ou mais, viram uma fileira embaixo.
function GradeDesktop({ midias, ativo }: { midias: Midia[]; ativo: boolean }) {
  const [principal, ...resto] = midias;
  const fileira = resto.length >= 3;
  const largura = fileira ? Math.round(36 / resto.length) : 23;
  return (
    <div
      className={`grid h-full gap-4 ${
        fileira ? "grid-rows-[minmax(0,1.7fr)_minmax(0,1fr)]" : resto.length ? "grid-cols-[1.45fr_1fr]" : ""
      }`}
    >
      <div className="moldura relative min-h-0">
        <MidiaItem m={principal} ativo={ativo} sizes={`(min-width: 1024px) ${fileira ? 40 : 34}vw, 0px`} />
      </div>
      {resto.length > 0 && (
        <div
          className="grid min-h-0 gap-4"
          style={fileira ? { gridTemplateColumns: `repeat(${resto.length}, minmax(0, 1fr))` } : { gridAutoRows: "minmax(0, 1fr)" }}
        >
          {resto.map((m) => (
            <div key={m.alt} className="moldura relative min-h-0">
              <MidiaItem m={m} ativo={ativo} sizes={`(min-width: 1024px) ${largura}vw, 0px`} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Abas de ambientes: no desktop a lista fica à esquerda e o ambiente
// escolhido (fotos + detalhes) à direita; no celular as abas viram uma
// fileira rolável em cima.
export function Estrutura() {
  const [ativo, setAtivo] = useState(0);
  const abas = useRef<(HTMLButtonElement | null)[]>([]);
  const espera = useRef<number | undefined>(undefined);

  // Com mouse, passar por cima já troca o ambiente. A pequena espera evita
  // trocas à toa quando o cursor só cruza a lista a caminho de outro lugar.
  const aoEntrar = (i: number) => (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(espera.current);
    espera.current = window.setTimeout(() => setAtivo(i), 90);
  };
  const aoSair = () => window.clearTimeout(espera.current);
  useEffect(() => () => window.clearTimeout(espera.current), []);
  const ambientes = estrutura.ambientes;
  const atual = ambientes[ativo];
  const extra = extras[ativo];

  // Setas do teclado trocam de aba (padrão de abas acessíveis)
  const teclado = (e: KeyboardEvent<HTMLButtonElement>) => {
    const passo = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    let alvo: number | undefined;
    if (passo) alvo = (ativo + passo + ambientes.length) % ambientes.length;
    if (e.key === "Home") alvo = 0;
    if (e.key === "End") alvo = ambientes.length - 1;
    if (alvo === undefined) return;
    e.preventDefault();
    setAtivo(alvo);
    abas.current[alvo]?.focus();
  };

  return (
    <section id="estrutura" className="border-t border-linha py-20 md:py-40">
      <div className={container}>
        <Reveal className="mx-auto max-w-[760px] text-center">
          <h2 className="secao-titulo text-titulo">{estrutura.titulo}</h2>
          <p className="mx-auto mt-6 max-w-[34em] text-lg leading-[1.6] text-texto-suave md:text-xl">
            {estrutura.intro}
          </p>
        </Reveal>

        <div className="mt-14 md:mt-20 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 xl:gap-24">
          {/* Abas */}
          <div
            role="tablist"
            aria-label="Ambientes do rancho"
            aria-orientation="vertical"
            className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:block lg:border-t lg:border-titulo"
          >
            {ambientes.map((amb, i) => {
              const sel = i === ativo;
              return (
                <button
                  key={amb.titulo}
                  ref={(el) => {
                    abas.current[i] = el;
                  }}
                  role="tab"
                  id={`aba-${i}`}
                  aria-selected={sel}
                  aria-controls="painel-ambiente"
                  tabIndex={sel ? 0 : -1}
                  onClick={() => setAtivo(i)}
                  onPointerEnter={aoEntrar(i)}
                  onPointerLeave={aoSair}
                  onKeyDown={teclado}
                  className={[
                    "group text-left transition-[background-color,color,border-color,opacity,scale] duration-200 ease-strong active:scale-[0.98] lg:active:scale-100",
                    // celular: grade 2x2 de botões com título e resumo
                    "flex min-h-[76px] flex-col justify-center rounded-[14px] border px-4 py-3",
                    sel ? "border-titulo bg-titulo text-claro" : "border-linha bg-fundo text-titulo",
                    // desktop: linhas grandes
                    "lg:min-h-0 lg:w-full lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:rounded-none lg:border-0 lg:border-b lg:border-linha lg:bg-transparent lg:px-0 lg:py-7 lg:text-titulo",
                    sel ? "" : "lg:[&_.aba-nome]:text-titulo/60",
                  ].join(" ")}
                >
                  <span className="lg:block">
                    <span className="aba-nome block text-[16px] leading-tight font-semibold transition-colors duration-200 lg:titulo lg:text-[clamp(1.75rem,2.6vw,2.4rem)] lg:leading-[1.05]">
                      {amb.titulo}
                    </span>
                    <span
                      className={`mt-1 block text-[13px] leading-snug lg:mt-2 lg:text-[17px] lg:font-medium lg:text-texto-suave ${
                        sel ? "text-claro/80" : "text-texto-suave"
                      }`}
                    >
                      {extras[i].resumo}
                    </span>
                  </span>
                  <ArrowRight
                    size={24}
                    aria-hidden="true"
                    className={`hidden shrink-0 transition-[opacity,translate] duration-300 ease-strong lg:block ${
                      sel ? "opacity-100" : "-translate-x-2 opacity-0"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Ambiente escolhido */}
          <div
            id="painel-ambiente"
            role="tabpanel"
            aria-labelledby={`aba-${ativo}`}
            tabIndex={0}
            className="mt-6 rounded-sm lg:mt-0"
          >
            {/* Desktop: as fotos de todos os ambientes ficam empilhadas e a do
                escolhido aparece por cima da anterior (sem tela vazia no meio) */}
            <div className="relative hidden lg:block lg:h-[min(62svh,560px)]">
              {ambientes.map((amb, i) => (
                <div
                  key={amb.titulo}
                  data-ativo={i === ativo || undefined}
                  aria-hidden={i !== ativo}
                  className="camada-ambiente absolute inset-0"
                >
                  <GradeDesktop midias={extras[i].midias} ativo={i === ativo} />
                </div>
              ))}
            </div>

            {/* Celular e tablet: só o ambiente escolhido, com fade suave */}
            <div key={ativo} className="painel-ambiente lg:hidden">
              <div className="trilho -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 md:-mx-12 md:scroll-px-12 md:px-12">
                {extra.midias.map((m) => (
                  <div
                    key={m.alt}
                    className="moldura relative aspect-[4/3] w-[86%] shrink-0 snap-start sm:w-[62%]"
                  >
                    <MidiaItem m={m} ativo sizes="(min-width: 1024px) 0px, (min-width: 640px) 62vw, 86vw" />
                  </div>
                ))}
              </div>
            </div>

            <div key={`texto-${ativo}`} className="painel-texto mt-5 md:mt-9">
              {/* o nome e o resumo já aparecem no botão escolhido */}
              <h3 className="sr-only">{atual.titulo}</h3>
              {atual.itens.length > 1 ? (
                <Camas itens={atual.itens} />
              ) : (
                <p className="max-w-[38em] text-[17px] leading-[1.6] text-texto-suave md:text-lg">
                  {atual.itens[0]}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-16 flex justify-center md:mt-20">
          <a
            href={links.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="group py-2 text-center text-[17px] leading-7 font-semibold text-acento"
          >
            <span className="underline decoration-acento/30 underline-offset-[6px] transition-[text-decoration-color] duration-150 group-hover:decoration-acento">
              {estrutura.linkInstagram}
            </span>
            <ArrowUpRight
              size={18}
              aria-hidden="true"
              className="ml-1.5 inline align-[-3px] transition-transform duration-200 ease-strong group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
            />
          </a>
        </div>
      </div>
    </section>
  );
}
