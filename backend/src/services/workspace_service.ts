import {
  createWorkspace,
  deleteWorkspace,
  getAllWorkspaces,
  getUserWorkspaces,
  getWorkspaceById,
  isWorkspaceMember,
  restoreWorkspace,
  softDeleteWorkspace,
} from "@/models/workspace_model.js";
import {
  executeTransferOwnership,
  getMembersByWorkspaceId,
  insertWorkspaceMember,
  removeWorkspaceMember,
  removeWorkspaceMemberByUser,
} from "@/models/workspace_member_model.js";
import {
  generateInviteLink,
  getInviteByToken,
  getInvitePreviewByToken,
} from "@/models/workspace_invite_model.js";
import { AppError } from "@/utils/app_error.js";
import { uploadImage } from "@/utils/upload_image.js";

const getActiveWorkspaceOrThrow = async (workspaceId: number) => {
  const workspace = await getWorkspaceById(workspaceId);

  if (!workspace || workspace.deleted_at !== null) {
    throw new AppError("Workspace Not Found", 404);
  }

  return workspace;
};

export const createNewWorkspaceService = async (
  workspaceName: string,
  workspaceDescription: string,
  userId: number,
  fileBuffer?: Buffer,
) => {
  let logoUrl = null;

  if (fileBuffer) {
    logoUrl = await uploadImage(fileBuffer, "vanta/workspaces");
  }

  const workspace = await createWorkspace(
    workspaceName,
    workspaceDescription,
    userId,
    logoUrl,
  );

  await insertWorkspaceMember(workspace.id, userId, "owner");

  return workspace;
};

export const fetchEveryWorkspaceService = async (
  limit: number,
  offset: number,
) => {
  return getAllWorkspaces(limit, offset);
};

export const removeWorkspaceService = async (
  workspaceId: number,
  userId?: number,
  role?: string,
) => {
  const workspace = await getActiveWorkspaceOrThrow(workspaceId);

  if (role !== "admin" && workspace.owner_id !== userId) {
    throw new AppError("Forbidden", 403);
  }

  return softDeleteWorkspace(workspaceId);
};

export const hardDeleteWorkspaceService = async (
  workspaceId: number,
  role?: string,
) => {
  if (role !== "admin") {
    throw new AppError("Forbidden", 403);
  }

  const workspace = await deleteWorkspace(workspaceId);

  if (!workspace) {
    throw new AppError("Workspace Not Found", 404);
  }

  return workspace;
};

export const recoverWorkspaceService = async (
  workspaceId: number,
  role?: string,
) => {
  if (role !== "admin") {
    throw new AppError("Forbidden", 403);
  }

  const workspace = await restoreWorkspace(workspaceId);

  if (!workspace) {
    throw new AppError("Workspace Not Found", 404);
  }

  return workspace;
};

export const fetchWorkspaceMembersService = async (
  workspaceId: number,
  limit: number,
  offset: number,
) => {
  return getMembersByWorkspaceId(workspaceId, limit, offset);
};

export const kickoutWorkspaceMemberService = async (
  memberId: number,
  workspaceId: number,
) => {
  const workspaceMember = await removeWorkspaceMember(memberId, workspaceId);

  if (!workspaceMember) {
    throw new AppError("Workspace Member Not Found", 404);
  }

  return workspaceMember;
};

export const transferOwnershipService = async (
  workspaceId: number,
  ownerId: number,
  newOwnerId: number,
) => {
  return executeTransferOwnership(workspaceId, ownerId, newOwnerId);
};

export const leaveWorkspaceService = async (
  workspaceId: number,
  userId: number,
) => {
  const workspace = await getActiveWorkspaceOrThrow(workspaceId);

  if (workspace.owner_id === userId) {
    throw new AppError(
      "You are the owner. Transfer ownership or delete the workspace before leaving.",
      400,
    );
  }

  const workspaceMember = await removeWorkspaceMemberByUser(
    userId,
    workspaceId,
  );

  if (!workspaceMember) {
    throw new AppError("Workspace Member Not Found", 404);
  }

  return workspaceMember;
};

export const fetchUserWorkspacesService = async (userId: number) => {
  return getUserWorkspaces(userId);
};

export const generateWorkspaceInviteService = async (
  workspaceId: number,
  userId: number,
) => {
  const workspace = await getActiveWorkspaceOrThrow(workspaceId);

  if (workspace.owner_id !== userId) {
    throw new AppError("Unauthorized", 403);
  }

  const invite = await generateInviteLink(workspaceId, userId);
  const inviteLink = `${process.env.FRONTEND_URL}/join/${invite.token}`;

  return {
    invite_link: inviteLink,
    expires_at: invite.expires_at,
    token: invite.token,
  };
};

export const joinWorkspaceViaInviteService = async (
  token: string,
  userId: number,
) => {
  const invite = await getInviteByToken(token);

  if (!invite) {
    throw new AppError("Invalid or Expired Invite Link", 400);
  }

  const alreadyMember = await isWorkspaceMember(invite.workspace_id, userId);

  if (alreadyMember) {
    return {
      alreadyMember: true,
      workspaceId: invite.workspace_id,
    };
  }

  await insertWorkspaceMember(invite.workspace_id, userId, "member");

  return {
    alreadyMember: false,
    workspaceId: invite.workspace_id,
  };
};

export const getInvitePreviewService = async (token: string) => {
  const invite = await getInvitePreviewByToken(token);

  if (!invite) {
    throw new AppError("Invalid or Expired Invite Link", 400);
  }

  return {
    workspaceName: invite.name,
    logo_url: invite.logo_url,
    member_count: invite.members,
    member_avatars: invite.member_avatars,
  };
};
