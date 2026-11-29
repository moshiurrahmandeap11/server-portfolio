import status from "http-status";
import { catchAsync } from "../../shared/catchAsync.js";
import { sendResponse } from "../../shared/sendResponse.js";
import { IProjectFiles } from "./project.interface.js";
import { projectService } from "./project.service.js";

const getAllProjects = catchAsync(async (_req, res) => {
  const projects = await projectService.getAllProjects();

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Projects fetched successfully",
    count: projects.length,
    data: projects,
  });
});

const getProjectBySlug = catchAsync(async (req, res) => {
  const project = await projectService.getProjectBySlug(String(req.params.slug));

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Project fetched successfully",
    data: project,
  });
});

const createProject = catchAsync(async (req, res) => {
  const files = req.files as IProjectFiles | undefined;
  const project = await projectService.createProject(req.body, files);

  sendResponse(res, {
    httpStatusCode: status.CREATED,
    success: true,
    message: "Project created successfully",
    data: project,
  });
});

const updateProject = catchAsync(async (req, res) => {
  const files = req.files as IProjectFiles | undefined;
  const project = await projectService.updateProject(
    String(req.params.slug),
    req.body,
    files
  );

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Project updated successfully",
    data: project,
  });
});

const deleteProject = catchAsync(async (req, res) => {
  await projectService.deleteProject(String(req.params.slug));

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Project deleted successfully",
  });
});

export const projectController = {
  getAllProjects,
  getProjectBySlug,
  createProject,
  updateProject,
  deleteProject,
};
