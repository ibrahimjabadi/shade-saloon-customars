import { useEffect, useState } from "react";
import { Icon } from "../components/Icon";
import { Sheet } from "../components/ui";
import {
  canPrompt,
  installKind,
  iosLayout,
  justInstalled,
  onInstallChange,
  phoneIsRtl,
  promptInstall,
} from "../lib/install";
import { useApp, useT } from "../store/app";

/** Opened by the install link: one button on Chrome/Edge, the Share-menu
 * steps on iPhone, and "open it in a real browser" inside Instagram etc. */
export function Install({ onClose, reason }: { onClose: () => void; reason?: "book" }) {
  const t = useT();
  const say = useApp((s) => s.say);
  const [, bump] = useState(0);
  const [done, setDone] = useState(justInstalled());
  useEffect(
    () =>
      onInstallChange(() => {
        bump((n) => n + 1);
        if (justInstalled()) setDone(true);
      }),
    [],
  );
  const kind = installKind();
  const link = `${location.origin}${import.meta.env.BASE_URL}?install`;

  const install = async () => {
    if (await promptInstall()) setDone(true);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      say(t("installCopied"));
    } catch {
      say(link);
    }
  };

  return (
    <Sheet title={reason === "book" ? t("installToBookTitle") : t("installTitle")} onClose={onClose} tall={false}>
      <div className={`install ${kind === "ios" ? "compact" : ""}`}>
        <img className="install-icon" src={`${import.meta.env.BASE_URL}assets/icon-192.png`} alt="" />
        {done ? (
          <>
            <p className="install-lead">
              <Icon name="check" size={18} /> {t("installDone")}
            </p>
            <button className="btn gold block" onClick={onClose}>
              {t("done")}
            </button>
          </>
        ) : (
          <>
            <p className="install-lead">{reason === "book" ? t("installToBookSub") : t("installSub")}</p>
            {kind === "prompt" && canPrompt() && (
              <button className="btn gold block" onClick={install}>
                <Icon name="download" size={18} /> {t("installBtn")}
              </button>
            )}
            {kind === "ios" && <IosSteps />}
            {kind === "menu" && (
              <ol className="install-steps">
                <li>
                  {t("menuStep1")} <Icon name="more" size={18} />
                </li>
                <li>{t("menuStep2")}</li>
              </ol>
            )}
            {kind === "inapp" && (
              <>
                <p className="install-steps">{t("inappNote")}</p>
                <button className="btn soft block" onClick={copy}>
                  <Icon name="link" size={18} /> {t("installCopy")}
                </button>
              </>
            )}
            {/* on iPhone the ✕ closes it: the bottom is kept free for the arrow */}
            {kind === "ios" ? (
              <div className="ios-arrow-room" />
            ) : (
              <button className="btn ghost block" onClick={onClose}>
                {t("installLater")}
              </button>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}

// Look-alikes of what the person taps in Safari, so each step shows the
// exact button to look for.
const Dots = () => <span className="ios-key dots">•••</span>;
const Share = () => (
  <span className="ios-key">
    <Icon name="share" size={17} />
  </span>
);
const AddRow = ({ label }: { label: string }) => (
  <span className="ios-row">
    {label}
    <Icon name="addbox" size={17} />
  </span>
);
const AddBtn = ({ label }: { label: string }) => <span className="ios-add">{label}</span>;

function IosSteps() {
  const t = useT();
  const layout = iosLayout();
  const steps =
    layout === "s26"
      ? [
          [t("ios26Step1"), <Dots key="k" />],
          [t("ios26Step2"), <Share key="k" />],
          [t("ios26Step3"), <AddRow key="k" label={t("iosAddLabel")} />],
          [t("iosStepAdd"), <AddBtn key="k" label={t("iosAddBtn")} />],
        ]
      : [
          [layout === "top" ? t("iosTopStep1") : t("iosStep1"), <Share key="k" />],
          [t("iosStep2"), <AddRow key="k" label={t("iosAddLabel")} />],
          [t("iosStepAdd"), <AddBtn key="k" label={t("iosAddBtn")} />],
        ];
  // the arrow points at the bar below the page (not on iPad / top layouts)
  const arrow = layout === "top" ? null : layout === "s18" ? "mid" : phoneIsRtl() ? "left" : "right";
  return (
    <>
      <ol className="ios-steps">
        {steps.map(([text, key], i) => (
          <li key={i}>
            <span className="n">{i + 1}</span>
            <span className="tx">{text}</span>
            {key}
          </li>
        ))}
      </ol>
      <p className="muted install-note">{t("iosNote")}</p>
      {arrow && (
        <div className={`ios-arrow ${arrow}`} aria-hidden="true">
          <span>{t("iosHere")}</span>
          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 4v15M6 13l6 6 6-6" />
          </svg>
        </div>
      )}
    </>
  );
}
