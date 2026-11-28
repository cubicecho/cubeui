/**
 * The half of `StatusBadge` a rendered story cannot check: the map is keyed by the app's status
 * type, so a status left out of it is a build error, while the `status` itself takes any string,
 * so one a newer server sends still compiles.
 *
 * This file is never rendered. It is a test that runs under `tsc --noEmit`, and every
 * `@ts-expect-error` in it fails the build if the error it expects stops happening.
 */

import { StatusBadge as Compiled } from "../compiled/status-badge";
import { StatusBadge as Native, type StatusLook } from "../registry/ui/status-badge";

type HostStatus = "ONLINE" | "UNREACHABLE";

const HOST_STATUSES = {
  ONLINE: { label: "Online", variant: "positive" },
  UNREACHABLE: { label: "Unreachable", variant: "destructive" },
} as const satisfies Record<HostStatus, StatusLook>;

/** A map typed by the app's own `Record`, as engrafo's is. */
const RUN_STATUSES: Readonly<Record<string, StatusLook>> = {
  ok: { label: "Finished", variant: "positive" },
};

export function StatusBadgeTypeAssertions({ fromServer }: { fromServer: string }) {
  return (
    <>
      <Native status="ONLINE" statuses={HOST_STATUSES} />
      <Native status={fromServer} statuses={HOST_STATUSES} />
      <Native status={fromServer} statuses={RUN_STATUSES} />
      <Compiled status="UNREACHABLE" statuses={HOST_STATUSES} />
      <Compiled status={fromServer} statuses={HOST_STATUSES} />
      {/* @ts-expect-error each entry has a label and a variant */}
      <Native status="ONLINE" statuses={{ ONLINE: { label: "Online" } }} />
      {/* @ts-expect-error a variant is one of Badge's */}
      <Native status="ONLINE" statuses={{ ONLINE: { label: "Online", variant: "green" } }} />
    </>
  );
}

/** A map that leaves a status out is refused where it is written, by its `satisfies`. */
export const MISSING = {
  ONLINE: { label: "Online", variant: "positive" },
  // @ts-expect-error UNREACHABLE has no look
} as const satisfies Record<HostStatus, StatusLook>;
