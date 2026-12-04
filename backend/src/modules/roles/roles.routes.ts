import { Router } from "express";
import { RolesController } from "./roles.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";

export const rolesRouter = Router();

rolesRouter.get("/catalog", RolesController.getCatalog);
rolesRouter.get("/me", authenticate, RolesController.getMyRolesAndApplications);
rolesRouter.post("/apply", authenticate, RolesController.applyForRole);
rolesRouter.put("/applications/:id/withdraw", authenticate, RolesController.withdrawApplication);
rolesRouter.put("/profiles/:roleName", authenticate, RolesController.updateMyRoleProfile);
rolesRouter.post("/switch", authenticate, RolesController.switchActiveRole);
