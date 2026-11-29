import status from "http-status";
import { catchAsync } from "../../shared/catchAsync.js";
import { sendResponse } from "../../shared/sendResponse.js";
import { IBlogFiles } from "./blog.interface.js";
import { blogService } from "./blog.service.js";

const getAllBlogs = catchAsync(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const summary = req.query.summary === "true";

  const { result, cached } = await blogService.getAllBlogs(page, limit, summary);

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: cached
      ? "All blogs successfully fetched (cached)"
      : "All blogs successfully fetched",
    data: result.data,
    pagination: result.pagination,
  });
});

const getBlogById = catchAsync(async (req, res) => {
  const blog = await blogService.getBlogById(String(req.params.id));

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Blog fetched successfully",
    data: blog,
  });
});

const incrementView = catchAsync(async (req, res) => {
  const views = await blogService.incrementView(String(req.params.id));

  res.status(status.OK).json({
    success: true,
    message: "View count updated",
    views,
  });
});

const toggleLike = catchAsync(async (req, res) => {
  const action = req.body.action === "unlike" ? "unlike" : "like";
  const likes = await blogService.toggleLike(String(req.params.id), action);

  res.status(status.OK).json({
    success: true,
    message: action === "unlike" ? "Unliked blog" : "Liked blog",
    likes,
  });
});

const createBlog = catchAsync(async (req, res) => {
  const files = req.files as IBlogFiles | undefined;
  const blog = await blogService.createBlog(req.body, files);

  sendResponse(res, {
    httpStatusCode: status.CREATED,
    success: true,
    message: "Blog created successfully with thumbnail",
    data: blog,
  });
});

const updateBlog = catchAsync(async (req, res) => {
  const files = req.files as IBlogFiles | undefined;
  const blog = await blogService.updateBlog(String(req.params.id), req.body, files, false);

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Blog updated successfully",
    data: blog,
  });
});

const patchBlog = catchAsync(async (req, res) => {
  const files = req.files as IBlogFiles | undefined;
  const blog = await blogService.updateBlog(String(req.params.id), req.body, files, true);

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Blog partially updated successfully",
    data: blog,
  });
});

const deleteBlog = catchAsync(async (req, res) => {
  await blogService.deleteBlog(String(req.params.id));

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Blog deleted successfully",
  });
});

export const blogController = {
  getAllBlogs,
  getBlogById,
  incrementView,
  toggleLike,
  createBlog,
  updateBlog,
  patchBlog,
  deleteBlog,
};
