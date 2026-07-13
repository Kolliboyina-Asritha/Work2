const mongoose = require('mongoose');
const Schema=mongoose.Schema;
const performanceSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    month: {
        type: Number,
        required: true,
        min: 1,
        max: 12
    },

    year: {
        type: Number,
        required: true,
        min: 2000
    },

    attendanceScore: {
        type: Number,
        default: 0,
        min: 0,
        max: 30
    },

    taskScore: {
        type: Number,
        default: 0,
        min: 0,
        max: 40
    },

    deadlineScore: {
        type: Number,
        default: 0,
        min: 0,
        max: 20
    },

    contributionScore: {
        type: Number,
        default: 0,
        min: 0,
        max: 10
    },

    overallScore: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    }

}, {
    timestamps: true
});

// One performance record per employee per month
performanceSchema.index(
    {
        employee: 1,
        month: 1,
        year: 1
    },
    {
        unique: true
    }
);

// Faster leaderboard sorting
performanceSchema.index({
    overallScore: -1
});

module.exports = mongoose.model(
    'Performance',
    performanceSchema
);