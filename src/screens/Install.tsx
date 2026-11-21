import { useEffect, useState } from "react";
import { Icon } from "../components/Icon";
import { Sheet } from "../components/ui";
import { canPrompt, installKind, justInstalled, onInstallChange, promptInstall } from "../lib/install";
import { useApp, useT } from "../store/app";

/** Opened by the install link: one button on Chrome/Edge, the Share-menu
 * steps on iPhone, and "open it in a real browser" inside Instagram etc. */
export function Install({ onClose }: { onClose: () => void }) {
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
    <Sheet title={t("installTitle")} onClose={onClose} tall={false}>
      <div className="install">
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
            <p className="install-lead">{t("installSub")}</p>
            {kind === "prompt" && canPrompt() && (
              <button className="btn gold block" onClick={install}>
                <Icon name="download" size={18} /> {t("installBtn")}
              </button>
            )}
            {kind === "ios" && (
              <ol className="install-steps">
                <li>
                  {t("iosStep1")} <Icon name="share" size={18} />
                </li>
                <li>
                  {t("iosStep2")} <Icon name="addbox" size={18} />
                </li>
                <li>{t("iosStep3")}</li>
              </ol>
            )}
            {kind === "ios" && <p className="muted install-note">{t("iosNote")}</p>}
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
            <button className="btn ghost block" onClick={onClose}>
              {t("installLater")}
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}
