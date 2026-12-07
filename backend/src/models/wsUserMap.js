import mongoose from 'mongoose';
const wsUserMapSchema = new mongoose.Schema({
  UserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  workspaceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Workspace",
    required: true
  },
  role: {
    type: String,
    enum: ["Admin", "Member"],
    default: "Member",
    required: true
  }
});

const Map = mongoose.model('wsUserMap', wsUserMapSchema, 'wsUserMap');
export default Map; 