import { Request, Response } from "express";
import {
  createNewWorkspaceService,
  fetchEveryWorkspaceService,
  fetchUserWorkspacesService,
  fetchWorkspaceMembersService,
  generateWorkspaceInviteService,
  getInvitePreviewService,
  hardDeleteWorkspaceService,
  joinWorkspaceViaInviteService,
  kickoutWorkspaceMemberService,
  leaveWorkspaceService,
  recoverWorkspaceService,
  removeWorkspaceService,
  transferOwnershipService,
} from "@/services/workspace_service.js";
import { AppError } from "@/utils/app_error.js";

export const createNewWorkspace = async (req: Request, res: Response) => {
  const { workspace_name, workspace_description } = req.body;
  const userId = Number(req.user?.id);

  if (!userId) {
    throw new AppError("Unauthorized, Please Login", 401);
  }

  if (!workspace_name) {
    throw new AppError("Invalid Workspace Name Please Try Again.", 400);
  }

  const workspace = await createNewWorkspaceService(
    workspace_name,
    workspace_description,
    userId,
    req.file?.buffer,
  );

  return res
    .status(200)
    .json({ message: "Workspace created successfully", data: workspace });
};

export const fetchEveryWorkspace = async (req: Request, res: Response) => {
  const { limit, offset } = req.query;
  const limitNum = limit ? Number(limit) : 10;
  const offsetNum = offset ? Number(offset) : 0;

  if (isNaN(limitNum) || isNaN(offsetNum)) {
    throw new AppError("Invalid Limit or Offset Please Try Again.", 400);
  }

  const workspaces = await fetchEveryWorkspaceService(limitNum, offsetNum);

  if (workspaces.length === 0) {
    return res.status(200).json({ message: "No Workspace Found" });
  }

  return res
    .status(200)
    .json({ message: "Workspace Fetched Successfully", data: workspaces });
};

export const removeWorkspace = async (req: Request, res: Response) => {
  const idNum = Number(req.params.id);

  if (isNaN(idNum)) {
    throw new AppError("Invalid ID", 400);
  }

  const result = await removeWorkspaceService(
    idNum,
    req.user?.id,
    req.user?.role,
  );

  return res
    .status(200)
    .json({ message: "Workspace deleted successfully", data: result });
};

export const hardDeleteWorkspace = async (req: Request, res: Response) => {
  const idNum = Number(req.params.id);

  if (isNaN(idNum)) {
    throw new AppError("Invalid ID", 400);
  }

  const workspace = await hardDeleteWorkspaceService(idNum, req.user?.role);

  return res.status(200).json({
    message: "Workspace hard deleted successfully",
    data: workspace,
  });
};

export const recoverWorkspace = async (req: Request, res: Response) => {
  const idNum = Number(req.params.id);

  if (isNaN(idNum)) {
    throw new AppError("Invalid ID", 400);
  }

  const workspace = await recoverWorkspaceService(idNum, req.user?.role);

  return res
    .status(200)
    .json({ message: "Workspace restored successfully", data: workspace });
};

export const fetchWorkspaceMembers = async (req: Request, res: Response) => {
  const { id, limit, offset } = req.params;
  const idNum = Number(id);
  const limitNum = Number(limit) || 10;
  const offsetNum = Number(offset) || 0;

  if (isNaN(idNum)) {
    throw new AppError("Invalid ID", 400);
  }

  const workspaceMembers = await fetchWorkspaceMembersService(
    idNum,
    limitNum,
    offsetNum,
  );

  if (workspaceMembers.length === 0) {
    return res
      .status(200)
      .json({ message: "Your Alone No Member Found in Your Workspace" });
  }

  return res.status(200).json({
    message: "Workspace Members Fetched Successfully",
    data: workspaceMembers,
  });
};

export const kickoutWorkspaceMember = async (req: Request, res: Response) => {
  const idNum = Number(req.params.id);
  const workspaceId = Number(req.params.workspace_id);

  if (isNaN(idNum) || isNaN(workspaceId)) {
    throw new AppError("Invalid ID", 400);
  }

  const workspaceMember = await kickoutWorkspaceMemberService(
    idNum,
    workspaceId,
  );

  return res.status(200).json({
    message: "Workspace Member Removed Successfully",
    data: workspaceMember,
  });
};

export const transferOwnership = async (req: Request, res: Response) => {
  const { workspace_id, newOwner_id } = req.body;

  const workspaceId = Number(workspace_id);
  const ownerId = Number(req.user?.id);
  const newOwnerId = Number(newOwner_id);

  if (isNaN(workspaceId) || isNaN(ownerId) || isNaN(newOwnerId)) {
    throw new AppError(
      "Invalid Workspace ID, Owner ID or New Owner ID Please Try Again.",
      400,
    );
  }

  const result = await transferOwnershipService(
    workspaceId,
    ownerId,
    newOwnerId,
  );

  return res.status(200).json({
    message: "Ownership Transferred Successfully",
    data: {
      removeOwner: result.removeOwner,
      addNewOwner: result.addNewOwner,
    },
  });
};

export const leaveWorkspace = async (req: Request, res: Response) => {
  const workspaceId = Number(req.body.workspace_id);
  const userId = Number(req.user?.id);

  if (isNaN(userId) || isNaN(workspaceId)) {
    throw new AppError(
      "Invalid User ID or Workspace ID Please Try Again.",
      400,
    );
  }

  const workspaceMember = await leaveWorkspaceService(workspaceId, userId);

  return res.status(200).json({
    message: "Workspace Member Left Successfully",
    data: workspaceMember,
  });
};

export const fetchUserWorkspaces = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);

  if (!userId) {
    throw new AppError("Unauthorize", 401);
  }

  const workspaces = await fetchUserWorkspacesService(userId);

  if (!workspaces || workspaces.length === 0) {
    return res.status(200).json({ message: "No workspace Found" });
  }

  return res.status(200).json({
    message: "Fetched Successfully",
    data: workspaces,
  });
};

export const generateWorkspaceInvite = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);
  const workspaceId = Number(req.params.id);

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  if (isNaN(workspaceId)) {
    throw new AppError("Workspace ID Not Found Please Try Again.", 400);
  }

  const data = await generateWorkspaceInviteService(workspaceId, userId);

  return res.status(200).json({
    message: "Invite Link Generated Successfully",
    data,
  });
};

export const joinWorkspaceViaInvite = async (req: Request, res: Response) => {
  const { token } = req.params;
  const userId = Number(req.user?.id);

  if (typeof token !== "string") {
    throw new AppError("Invalid Invite Token Please Try Again", 400);
  }

  const result = await joinWorkspaceViaInviteService(token, userId);

  if (result.alreadyMember) {
    return res.status(200).json({
      message: "You are already a member of this workspace",
      data: result.workspaceId,
    });
  }

  return res.status(200).json({
    message: "Joined Workspace Successfully",
    data: { workspace_id: result.workspaceId },
  });
};

export const getInvitePreview = async (req: Request, res: Response) => {
  const { token } = req.params;

  if (typeof token !== "string") {
    throw new AppError("Invalid Invite Token Please Try Again", 400);
  }

  const data = await getInvitePreviewService(token);

  return res.status(200).json({
    message: "Invite Preview Fetched Successfully",
    data,
  });
};
