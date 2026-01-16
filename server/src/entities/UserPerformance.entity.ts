import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn, UpdateDateColumn } from "typeorm";
import { User } from "./User.entity";

@Entity("user_performance") // MySQL'deki tablo adın
export class UserPerformance {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column()
    userId!: string;

    @OneToOne(() => User, user => user.performance, { onDelete: 'CASCADE' })
    @JoinColumn({ name: "userId" })
    user!: User;

    // Dashboard Kartları
    @Column("decimal", { precision: 10, scale: 1, default: 0 })
    practiceTime!: number;

    @Column({ default: 0 })
    sessionsCompleted!: number;

    @Column({ default: 0 })
    averageScore!: number;

    @Column({ default: 0 })
    improvementRate!: number;

    // Yetenek Puanları
    @Column({ default: 0 })
    pronunciationScore!: number;

    @Column({ default: 0 })
    fluencyScore!: number;

    @Column({ default: 0 })
    grammarScore!: number;

    @Column({ default: 0 })
    vocabularyScore!: number;

    @Column({ default: 0 })
    liveMinutesToday!: number;

    @Column({ nullable: true })
    liveMinutesDate!: Date;

    @Column({ default: 0 })
    liveCurrentStreak!: number;

    @Column({ default: 0 })
    liveLongestStreak!: number;

    @Column({ nullable: true })
    liveLastActiveDate!: Date;

    @Column({ default: 0 })
    dailyLiveMinutes!: number;

    @Column({ default: 0 })
    dailyLiveStreak!: number;

    @UpdateDateColumn()
    updatedAt!: Date;
}