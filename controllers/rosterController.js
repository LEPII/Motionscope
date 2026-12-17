import { User } from "../model/user.js";

const publicAthletes = {
  path: "athletes",
  select: "username firstName lastName",
};

const getRosterList = async (req, res) => {
  const coachId = req.user._id;

  const coach = await User.findById(coachId).populate(publicAthletes);

  if (!coach) {
    return res.status(403).json({ message: "Coach not found." });
  }

  const roster = coach.athletes.map((athlete) => ({
    id: athlete._id,
    username: athlete.username,
    firstName: athlete.firstName,
    lastName: athlete.lastName,
  }));

  res.status(200).json(roster);
};

const addAthleteToRoster = async (req, res) => {
  const coachId = req.user._id;
  const { athleteId } = req.body;

  if (req.user.role !== "coach") {
    return res.status(403).send("Only coaches can manage their roster.");
  }

  const athlete = await User.findById(athleteId);
  if (!athlete || athlete.role !== "athlete") {
    return res.status(400).send("Invalid athlete ID provided.");
  }

  const coach = await User.findByIdAndUpdate(
    coachId,
    { $addToSet: { athletes: athleteId } },
    { returnDocument: "after" }
  ).populate(publicAthletes);

  if (!coach) {
    return res.status(404).send("Coach not found.");
  }

  res.status(200).send(coach.athletes);
};

const deleteAthleteFromRoster = async (req, res) => {
  const coachId = req.user._id;
  const { athleteId } = req.body;

  if (req.user.role !== "coach") {
    return res.status(403).send("Only coaches can manage their roster.");
  }


  const updatedCoach = await User.findOneAndUpdate(
    { _id: coachId, athletes: athleteId },
    { $pull: { athletes: athleteId } },
    { returnDocument: "after" }
  ).populate(publicAthletes);

  if (!updatedCoach) {
    return res.status(400).send("Athlete is not on your roster.");
  }

  res.status(200).send(updatedCoach.athletes);
};

const deleteSelfFromTheCoachRoster = async (req, res) => {
  const athleteId = req.user._id;
  const { coachId } = req.body;

  if (req.user.role !== "athlete") {
    return res
      .status(403)
      .send("Only athletes can remove themselves from a coach's roster.");
  }

  if (!coachId) {
    return res
      .status(400)
      .send("Coach ID is required to remove yourself from their roster.");
  }


  const { matchedCount } = await User.updateOne(
    { _id: coachId, athletes: athleteId },
    { $pull: { athletes: athleteId } }
  );

  if (matchedCount === 0) {
    return res
      .status(404)
      .json({ message: "Coach not found, or you're not on their roster." });
  }

  // Don't send the coach's roster back — it would expose the other athletes.
  res.status(200).json({ message: "You have left the coach's roster." });
};

export {
  getRosterList,
  addAthleteToRoster,
  deleteAthleteFromRoster,
  deleteSelfFromTheCoachRoster,
};
