import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn } from "typeorm";
import { User } from "./User.entity";

@Entity("user_settings")
export class UserSettings {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @OneToOne(() => User, { onDelete: "CASCADE" })
    @JoinColumn({ name: "userId" })
    user!: User;

    @Column()
    userId!: string;

    // Notifications
    @Column({ default: true })
    emailNotifications!: boolean;

    @Column({ default: true })
    pushNotifications!: boolean;

    @Column({ default: true })
    practiceReminders!: boolean;

    @Column({ default: true })
    weeklyReports!: boolean;

    @Column({ default: true })
    achievementAlerts!: boolean;

    @Column({ default: true })
    messageNotifications!: boolean;

    // Privacy
    @Column({ default: "public" })
    profileVisibility!: string; // "public" | "private" | "friends"

    @Column({ default: true })
    showProgress!: boolean;

    @Column({ default: true })
    showAchievements!: boolean;

    @Column({ default: true })
    allowDataCollection!: boolean;

    // Security
    @Column({ default: "30" })
    sessionTimeout!: string; // "15" | "30" | "60" | "never"

    @Column({ default: true })
    loginAlerts!: boolean;

    // Audio
    @Column({ default: "default" })
    microphoneInput!: string;

    @Column({ default: "default" })
    speakerOutput!: string;

    @Column({ default: true })
    autoAdjustVolume!: boolean;

    @Column({ default: true })
    noiseCancellation!: boolean;

    @Column({ default: true })
    pronunciationFeedback!: boolean;

    // Learning
    @Column({ default: "intermediate" })
    difficultyLevel!: string; // "beginner" | "intermediate" | "advanced"

    @Column({ default: false })
    autoAdvance!: boolean;

    @Column({ default: "30" })
    dailyGoal!: string; // minutes

    @Column({ default: "09:00" })
    practiceReminder!: string; // time format "HH:mm"
}

