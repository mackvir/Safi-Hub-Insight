import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";

import { kpiRouter } from "./routers/kpiRouter";
import { importRouter } from "./routers/importRouter";
import { proposalRouter } from "./routers/proposalRouter";
import { userRouter } from "./routers/userRouter";
import { auditRouter } from "./routers/auditRouter";
import { pageRouter } from "./routers/pageRouter";
import { mappingRouter } from "./routers/mappingRouter";
import { lineRouter } from "./routers/lineRouter";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  kpi: kpiRouter,
  import: importRouter,
  proposal: proposalRouter,
  user: userRouter,
  audit: auditRouter,
  page: pageRouter,
  mapping: mappingRouter,
  line: lineRouter,
});

export type AppRouter = typeof appRouter;
