import ResumeBuilder from "../models/ResumeBuilder.js";

function resumeFields(body) {
  const fields = ["personal", "summary", "education", "experience", "projects",
    "skills", "certifications", "template"];
  return Object.fromEntries(fields.filter(key => Object.hasOwn(body, key))
    .map(key => [key, body[key]]));
}

/*
====================================
Create Resume
====================================
*/
export const saveResume = async (req, res) => {
  try {
    const resume = await ResumeBuilder.create({
      user: req.user._id,
      ...resumeFields(req.body),
    });

    res.status(201).json({
      success: true,
      message: "Resume saved successfully",
      resume,
    });

  } catch (error) {
    console.error(error.name);

    res.status(500).json({
      success: false,
      message: "Could not process resume",
    });
  }
};

/*
====================================
Get User Resume
====================================
*/
export const getResume = async (req, res) => {
  try {
    const resume = await ResumeBuilder.findOne({
      user: req.user._id,
    });

    res.status(200).json({
      success: true,
      resume,
    });

  } catch (error) {
    console.error(error.name);

    res.status(500).json({
      success: false,
      message: "Could not process resume",
    });
  }
};

/*
====================================
Update Resume
====================================
*/
export const updateResume = async (req, res) => {
  try {
    const resume = await ResumeBuilder.findOneAndUpdate(
      {
        user: req.user._id,
      },
      { $set: resumeFields(req.body) },
      {
        new: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      success: true,
      message: "Resume updated successfully",
      resume,
    });

  } catch (error) {
    console.error(error.name);

    res.status(500).json({
      success: false,
      message: "Could not process resume",
    });
  }
};

/*
====================================
Delete Resume
====================================
*/
export const deleteResume = async (req, res) => {
  try {
    await ResumeBuilder.findOneAndDelete({
      user: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: "Resume deleted successfully",
    });

  } catch (error) {
    console.error(error.name);

    res.status(500).json({
      success: false,
      message: "Could not process resume",
    });
  }
};