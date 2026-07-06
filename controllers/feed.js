const { validationResult } = require("express-validator");
const Post = require("../models/post.models");
const User = require('../models/user.models')
const fs = require("fs");
const path = require("path");

exports.getPosts = (req, res, next) => {
  const currentPage = req.query.page || 1;
  const perPage = 2;
  let totalPosts;
  Post.countDocuments()
    .then((count) => {
      totalPosts = count;
      return Post.find().populate('creator')
        .skip((currentPage - 1) * perPage)
        .limit(perPage)
        .then((posts) => {
          res.status(200).json({
            message: "fetched posts successfully",
            posts: posts,
            totalItems: totalPosts,
          });
        });
    })
    .catch((err) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

exports.createPost = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error("Validation failed ");
    console.log(errors.array());
    error.statusCode = 422;
    throw error;
  }
  if (!req.file) {
    const error = new Error("No Image provided");
    error.statusCode = 422;
    throw error;
  }
  let creator;
  const imageUrl = req.file.path.replace("\\", "/");
  const post = new Post({
    title: req.body.title,
    content: req.body.content,
    imageUrl: imageUrl,
    creator: req.userId,
  });
  post
    .save()
    .then((result) => {
      console.log(result);
      return User.findById(req.userId)
    })
    .then(user => {
      creator = user;
      user.posts.push(post);
      return user.save();
    })
    .then(result => {
      return res.status(201).json({
        message: "Post created successfully!",
        post: post,
        creator: {
          _id: creator._id,
          name: creator.name
        }
      });
    })
    .catch((err) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

exports.getPost = (req, res, next) => {
  const postId = req.params.postId;
  Post.findById(postId)
    .then((post) => {
      if (!post) {
        const error = new Error("No post exists with that id");
        error.statusCode = 400;
        throw error;
      }
      res.status(200).json({
        message: "post fetched",
        post: post,
      });
    })
    .catch((err) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

exports.updatePost = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error("Validation failed ");
    console.log(errors.array());
    error.statusCode = 422;
    throw error;
  }
  console.log("WHy ---------------->", req.body, "------");
  const postId = req.params.postId;
  const title = req.body.title;
  const author = req.body.name;
  let imageUrl = req.body.image;
  const content = req.body.content;

  if (req.file) {
    imageUrl = req.file.path.replace("\\", "/");
  }

  if (!imageUrl) {
    const error = new Error("No file was given");
    error.statusCode = 422;
    throw error;
  }
  Post.findById(postId)
    .then((post) => {
      if (!post) {
        const error = new Error("Post not found");
        error.statusCode = 404;
        throw error;
      }
      if (post.creator.toString() !== req.userId) {
        console.log(post.creator, '-----', req.userId);
        const error = new Error("Not Authorized");
        error.statusCode = 403;
        throw error;
      }
      if (imageUrl !== post.imageUrl) clearImage(post.imageUrl);
      post.title = title;
      post.author = author;
      post.content = content;
      post.imageUrl = imageUrl;
      post.save().then((post) => {
        res.json({
          message: "Post updated successfully",
          post: post,
        });
      });
    })
    .catch((err) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

const clearImage = (filePath) => {
  filePath = path.join(__dirname, "..", filePath);
  fs.unlink(filePath, (err) => {
    console.log(err);
  });
};

exports.deletePost = (req, res, next) => {
  const postId = req.params.postId;

  Post.findById(postId)
    .then((post) => {
      if (!post) {
        const error = new Error("No post exists with that id");
        error.statusCode = 400;
        throw error;
      }
      if (post.creator.toString() !== req.userId) {
        console.log(post.creator, '-----', req.userId);
        const error = new Error("Not Authorized");
        error.statusCode = 403;
        throw error;
      }
      clearImage(post.imageUrl);
      return Post.findByIdAndDelete(postId)
        .then((result) => {
          return User.findById(req.userId);
        })
        .then((user) => {
          user.posts.pull(postId);
          return user.save();
        })
        .then(result => {
          res.status(200).json({
            message: "Delted successfully",
          });
        })
    })

    .catch((err) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

exports.getStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if(!user){
      const error = new Error("No User Found");
      error.statusCode = 404;
      throw error;
    }
    const status = user.status;
    res.status(200).json({
      message: "status send successfully",
      status: status
    });
  }
  catch (err) {
    if(!err.statusCode) err.statusCode = 500;
    next(err);
  }
};

exports.updateStatus = async (req, res, next) => {
  const status = req.body.status;
try {
  const user = await User.findById(req.userId);
  if(!user){
    const error = new Error("No user found");
    error.statusCode  = 404;
    throw error;
  }
  user.status = status;
  await user.save();
  res.status(200).json({
    message : 'status updated successfully',
    status : status
  })
} catch (error) {
    if(!error.statusCode) error.statusCode = 500
    next(error);
}

};
