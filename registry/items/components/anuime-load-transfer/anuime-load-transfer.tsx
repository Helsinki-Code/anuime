"use client";

import type { CSSProperties, ReactNode } from "react";

import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeLoadTransferProps = {
  online: boolean;
  /** Edits that haven't been sent yet, oldest first. Each needs its own id. */
  pending: string[];
  /** How many have gone across since the page opened. */
  sent?: number;
  cloudLabel?: ReactNode;
  deviceLabel?: ReactNode;
  className?: string;
};

const css = `
.anuime-load-transfer{width:100%;max-width:560px;color:var(--foreground)}
.anuime-load-transfer__bridge{position:relative;height:200px;overflow:hidden}
.anuime-load-transfer__beam{position:absolute;top:78px;right:0;left:0;height:16px;background:var(--input);transform-origin:86% 50%;transition:transform .5s var(--part-settle)}
.anuime-load-transfer[data-online="false"] .anuime-load-transfer__beam{transform:rotate(1.2deg)}
.anuime-load-transfer__pier{position:absolute;top:94px;bottom:0;display:grid;width:32%;align-content:start;padding:14px;background:var(--part-face);line-height:1.3;transition:transform .5s var(--part-settle),background .2s linear}
.anuime-load-transfer__pier>b{font-weight:700}
.anuime-load-transfer__pier>small{color:var(--part-mute);font-size:15px}
.anuime-load-transfer__pier[data-side="cloud"]{left:0}
.anuime-load-transfer__pier[data-side="device"]{right:0}
.anuime-load-transfer__pier[data-carrying="true"]{background:var(--primary);color:var(--primary-foreground)}
.anuime-load-transfer__pier[data-carrying="true"]>small{color:inherit}
.anuime-load-transfer[data-online="false"] .anuime-load-transfer__pier[data-side="cloud"]{transform:translateY(44px)}
.anuime-load-transfer__edit{position:absolute;top:36px;left:var(--at);display:grid;width:9%;height:42px;place-items:center;background:var(--foreground);color:var(--background);font-size:17px;font-weight:700}
.anuime-load-transfer[data-character="atlas"] .anuime-load-transfer__edit{transition:left .5s var(--part-settle),transform .3s linear;@starting-style{transform:translateY(-80px)}}
`;

/** Atlas's offline mode. When the cloud drops out, your work shifts onto the other support. */
export function AnuimeLoadTransfer({
  online,
  pending,
  sent = 0,
  cloudLabel = "Cloud",
  deviceLabel = "This device",
  className = "",
}: AnuimeLoadTransferProps) {
  const shown = pending.slice(0, 5);
  const waiting = pending.length;
  const say = online
    ? waiting > 0
      ? `Sending ${waiting}. ${sent} across so far.`
      : sent > 0
        ? `All ${sent} across. Nothing waiting.`
        : "Connected. Nothing waiting."
    : waiting > 0
      ? `Offline. ${waiting} ${waiting > 1 ? "edits are" : "edit is"} safe on this device.`
      : "Offline. Keep working.";
  return (
    <>
      <AnuimeSpecialStyle name="load-transfer" css={css} />
      <div
        {...anuimeOwn("atlas")}
        data-online={online}
        data-anuime-component="load-transfer"
        className={`anuime-part anuime-load-transfer ${className}`}
      >
        <div aria-hidden="true" className="anuime-load-transfer__bridge">
          {shown.map((id, index) => (
            <span
              key={id}
              className="anuime-load-transfer__edit"
              style={
                {
                  "--at": `${online ? 6 + index * 11 : 88 - (shown.length - 1 - index) * 11}%`,
                } as CSSProperties
              }
            >
              {index === 4 && waiting > 5 ? `+${waiting - 4}` : index + 1}
            </span>
          ))}
          <span className="anuime-load-transfer__beam" />
          <span data-side="cloud" data-carrying={online} className="anuime-load-transfer__pier">
            <b>{cloudLabel}</b>
            <small>{online ? "Carrying" : "Gone"}</small>
          </span>
          <span data-side="device" data-carrying={!online} className="anuime-load-transfer__pier">
            <b>{deviceLabel}</b>
            <small>{online ? "Standing by" : "Carrying"}</small>
          </span>
        </div>
        <p role="status" className="anuime-status" style={{ marginTop: 12 }}>
          {say}
        </p>
      </div>
    </>
  );
}
