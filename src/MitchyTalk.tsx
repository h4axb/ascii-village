// Talking to Mitchy: the workshop's chat window (same look as CraftModal),
// with reply buttons instead of a text field. The player can ask how he is
// doing or for Mitchy's horoscope of today; his answers are generated in his
// voice (docs/voice/Mitchy.md, llm.ts mitchySmallTalk
// / mitchyLuck). One luck reading per day: asking again repeats it.
//
// The luck reading is a daily saju (saju.ts): the first time, Mitchy asks for
// the player's birthday. It stays in this browser (shared by every link, so
// it is asked only once) and only the worked-out pillars reach the AI. ("Get a
// general horoscope" is only on /alt; an answer kept from before still counts.)
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as S from './sprites';
import { mitchyLuck, mitchySmallTalk } from './llm';
import { MITCHY_NAME } from './introPartB';
import { dailySaju } from './saju';
import { Bubble, ChatMessage, Frame, Sheet, type Speaker } from './ui';
import { useMitchyLook } from './useMitchyLook';
import { NEW_DESIGN } from './design';
import { BirthField, birthIso } from './BirthField';
import { isOffline, useOffline } from './recovery/online';

// his portrait follows his current look (the world editor can swap it)
const mitchySpeaker = (): Speaker => ({ name: MITCHY_NAME, look: S.MITCHY_PORTRAIT_LOOK, solid: {}, cover: true, fill: 1 });

// the first talk ever plugs the crafting tokens; after that, a greeting
const TOKEN_LINE = 'Have you tried a crafting token yet? I keep a few at the shop for curious neighbours.';
const GREETINGS = [
  'Ah, there you are! Pull up a crate. What’s on your mind?',
  'Well, look who wandered in. What can I do for you?',
  'The shop’s been quiet today. I could use some company.',
  'Welcome back! Found anything interesting lately?',
];

// The birthday and today's reading are about the player, not one game: every
// link shares them, so it is asked only once in this browser
const LUCK_KEY = 'asciia-mitchy-luck';
const BIRTH_KEY = 'asciia-birthdate'; // "YYYY-MM-DD", or "none" = a general horoscope
// birthdays given before they were shared were kept per link (/1, /2, /3)
const OLD_BIRTH_KEYS = ['1', '2', '3'].map((l) => `${BIRTH_KEY}-${l}`);
const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date()); // the player's own calendar day

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, v: string | null) {
  try {
    if (v === null) localStorage.removeItem(key);
    else localStorage.setItem(key, v);
  } catch {
    // storage blocked: he just asks again next time
  }
}
function readBirth(): string | null {
  const v = read(BIRTH_KEY);
  if (v) return v;
  const old = OLD_BIRTH_KEYS.map(read).find((x) => x);
  if (old) write(BIRTH_KEY, old);
  return old ?? null;
}
// today's reading, if it was made for the same birthday answer
function storedLuck(birth: string): string | null {
  try {
    const v = JSON.parse(read(LUCK_KEY) ?? 'null') as { day?: string; birth?: string; text?: string } | null;
    return v?.day === today() && v.birth === birth && v.text ? v.text : null;
  } catch {
    return null;
  }
}
const storeLuck = (birth: string, text: string) => write(LUCK_KEY, JSON.stringify({ day: today(), birth, text }));

// Settings → "Forget my birthday"
export const hasBirthDate = () => !!readBirth();
export const saidNoBirthDate = () => readBirth() === 'none';
export function forgetBirthDate() {
  for (const k of [BIRTH_KEY, ...OLD_BIRTH_KEYS]) write(k, null);
  write(LUCK_KEY, null);
}

const HOW_Q = 'Hey, Mitchy. How’s your day going?';
const LUCK_Q = 'What does Mitchy’s horoscope say today?';
// (the new design) no connection: no reading, not even a made-up one
const NO_STARS = 'I can’t read the stars while the connection is down. Let’s try again later.';
const MIN_BIRTH = '1900-01-01';

type Line = { who: 'mitchy' | 'me'; text: string };

export function MitchyTalk({
  player,
  money,
  first,
  onClose,
}: {
  player: Speaker;
  money: number;
  first: boolean; // the player's first talk with him: the crafting-token tip
  onClose: () => void;
}) {
  useMitchyLook();
  const mitchy = mitchySpeaker();
  const offline = useOffline() && NEW_DESIGN;
  const [lines, setLines] = useState<Line[]>(() => [
    { who: 'mitchy', text: first ? TOKEN_LINE : GREETINGS[Math.floor(Math.random() * GREETINGS.length)] },
  ]);
  const [busy, setBusy] = useState(false);
  const [picked, setSel] = useState(0);
  const [askingBirth, setAskingBirth] = useState(false);
  const [birth, setBirth] = useState('');
  const [birthPart, setBirthPart] = useState(false); // something is typed that is no date (yet)
  const [birthTouched, setBirthTouched] = useState(false); // the field was left, or sent
  const chatRef = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);

  function ask(question: string, answer: () => Promise<string>) {
    setLines((l) => [...l, { who: 'me', text: question }]);
    setBusy(true);
    void answer().then((text) => {
      if (!alive.current) return;
      setLines((l) => [...l, { who: 'mitchy', text }]);
      setBusy(false);
    });
  }

  const name = player.name;

  // the reading itself, for a stored birthday answer ("none": a general horoscope)
  function readStars(answer: string) {
    if (NEW_DESIGN && isOffline()) return Promise.resolve(NO_STARS);
    const known = storedLuck(answer);
    if (known) return Promise.resolve(`I checked again. The stars are sticking to their story. ${known}`);
    const saju = answer === 'none' ? null : dailySaju(answer, new Date());
    return mitchyLuck(name, new Date().toDateString(), saju).then((text) => {
      if (NEW_DESIGN && isOffline()) return NO_STARS; // lost on the way: that's no real reading
      storeLuck(answer, text);
      return text;
    });
  }
  function luck() {
    const answer = readBirth();
    if (answer) return ask(LUCK_Q, () => readStars(answer));
    // first time: a personal reading needs the birthday
    setLines((l) => [
      ...l,
      { who: 'me', text: LUCK_Q },
      { who: 'mitchy', text: NEW_DESIGN ? 'For a personal horoscope, I’ll need a birthday. When were you born?' : 'For a personal horoscope, I’ll need a birthday. Or shall we see what the stars have in mind for everyone today?' },
    ]);
    setAskingBirth(true);
  }
  function giveBirth(answer: string) {
    setAskingBirth(false);
    write(BIRTH_KEY, answer);
    const said =
      answer === 'none'
        ? 'I’d like a general horoscope, please.'
        : `I was born on ${new Date(`${answer}T12:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}.`;
    ask(said, () =>
      answer === 'none'
        ? readStars(answer).then((t) => (t === NO_STARS ? t : `Of course. Let’s see what the stars have in mind. ${t}`))
        : readStars(answer),
    );
  }
  const birthBad = birthTouched && (birthPart || (!!birth && (birth < MIN_BIRTH || birth > today())));
  const birthOk = /^\d{4}-\d{2}-\d{2}$/.test(birth) && birth >= MIN_BIRTH && birth <= today();

  // (new design) the typed date, "05.04.1996"
  const birthRef = useRef<HTMLInputElement>(null);
  const [birthText, setBirthText] = useState('');
  function typeBirth(text: string) {
    const iso = birthIso(text);
    setBirthText(text);
    setBirth(iso ?? '');
    setBirthPart(false);
    setBirthTouched(false);
    if (text.length === 10 && !(iso && iso >= MIN_BIRTH && iso <= today())) refuseBirth();
  }
  // no date that can be right: the field shakes, what was typed stays in it
  function refuseBirth() {
    setBirthPart(true);
    setBirthTouched(true);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    birthRef.current?.animate([0, -8, 8, -6, 6, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 400, easing: 'ease-in-out' });
  }

  const options = [
    {
      label: HOW_Q,
      go: () => ask(HOW_Q, () => mitchySmallTalk(name)),
    },
    ...(offline ? [] : [{ label: LUCK_Q, go: luck }]),
    { label: 'See you later!', go: onClose },
  ];
  const sel = Math.min(picked, options.length - 1);

  // arrows + Enter pick a reply (Esc closes, handled by the game)
  useEffect(() => {
    if (busy || askingBirth) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        setSel((s) => (s + (e.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        options[sel].go();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  // keep the newest message in view
  useLayoutEffect(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines.length, busy, askingBirth]);

  // consecutive lines from the same speaker share one face
  const groups: { who: Line['who']; texts: string[] }[] = [];
  for (const l of lines) {
    const g = groups[groups.length - 1];
    if (g && g.who === l.who) g.texts.push(l.text);
    else groups.push({ who: l.who, texts: [l.text] });
  }
  if (busy) {
    const g = groups[groups.length - 1];
    if (g && g.who === 'mitchy') g.texts.push('…');
    else groups.push({ who: 'mitchy', texts: ['…'] });
  }

  return (
    <Sheet label={askingBirth ? 'Mitchy’s horoscope' : 'Talk to Mitchy'} onBack={onClose} onClose={onClose} money={money} fill>
      <Frame className="cw3 talk">
        <div className="cw3-body">
          <div className="cw3-chat" ref={chatRef}>
            {groups.map((g, i) => (
              <ChatMessage key={i} who={g.who === 'me' ? player : mitchy} side={g.who === 'me' ? 'right' : 'left'}>
                {g.texts.map((t, j) => (
                  <Bubble key={j} className={t === '…' ? 'talk-typing' : undefined}>
                    {t}
                  </Bubble>
                ))}
              </ChatMessage>
            ))}
            {askingBirth && (
              <form
                className="talk-birth"
                id="talk-birth"
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  if (birthOk) giveBirth(birth);
                  else if (NEW_DESIGN) refuseBirth();
                  else setBirthTouched(true);
                }}
              >
                <label>
                  {!NEW_DESIGN && <span>Birthday</span>}
                  {NEW_DESIGN ? (
                    <BirthField
                      ref={birthRef}
                      value={birthText}
                      invalid={birthBad}
                      describedBy={birthBad ? 'birth-error' : undefined}
                      onChange={typeBirth}
                      onLeave={() => birthText && !birthOk && !birthBad && refuseBirth()}
                    />
                  ) : (
                    <input
                      type="date"
                      value={birth}
                      min={MIN_BIRTH}
                      max={today()}
                      autoFocus
                      aria-invalid={birthBad || undefined}
                      aria-describedby={birthBad ? 'birth-error' : undefined}
                      onChange={(e) => {
                        setBirth(e.target.value);
                        setBirthPart(e.target.validity.badInput);
                      }}
                      onBlur={(e) => {
                        setBirthPart(e.target.validity.badInput);
                        setBirthTouched(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key !== 'Escape') e.stopPropagation(); // typing stays out of the world
                      }}
                    />
                  )}
                </label>
                {/* (new design: no words around the field; this one is only read out) */}
                {birthBad && (
                  <span className="talk-birth-error" id="birth-error" role="alert">
                    Enter a real date between 1 January 1900 and today.
                  </span>
                )}
                {/* (new design: only "Read it" in the corner, below) */}
                {!NEW_DESIGN && (
                  <div className="talk-birth-actions">
                    <button type="submit" className="ds-option" disabled={!birthOk}>
                      Get my horoscope
                    </button>
                    <button type="button" className="ds-option" onClick={() => giveBirth('none')}>
                      Get a general horoscope
                    </button>
                  </div>
                )}
                {!NEW_DESIGN && <span className="ds-muted talk-birth-note">The birthday is stored only in this browser.</span>}
              </form>
            )}
            {!busy && !askingBirth && (
              <div className="ds-options cw3-replies" role="listbox">
                {options.map((o, i) => (
                  <button
                    key={o.label}
                    role="option"
                    aria-selected={i === sel}
                    className={'ds-option' + (i === sel ? ' sel' : '')}
                    onMouseEnter={() => setSel(i)}
                    onClick={o.go}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        {/* the workshop's input row: its text field rests, "Read it" where it has "Craft it" */}
        {NEW_DESIGN && askingBirth && (
          <div className="cw3-bottom">
            <Frame className="cw3-prompt" brackets={false}>
              <input className="cw3-input" disabled placeholder="Enter your birthday to continue." aria-label="Message to Mitchy" />
              <span className="cw3-count">0/80</span>
            </Frame>
            <button type="submit" form="talk-birth" className="cw3-craft" disabled={!birthOk}>
              Read it
            </button>
          </div>
        )}
      </Frame>
    </Sheet>
  );
}
