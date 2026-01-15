import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from "typeorm";
import { User } from "./User.entity";

export enum VocabularyStatus {
    NEW = "new",
    LEARNING = "learning",
    MASTERED = "mastered"
}

export type CEFRLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

@Entity("user_vocabulary") // MySQL'deki tablo adı
export class UserVocabulary {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column()
    userId!: string;

    @ManyToOne(() => User, user => user.vocabulary, { onDelete: 'CASCADE' })
    @JoinColumn({ name: "userId" })
    user!: User;

    @Column()
    word!: string; // English word

    @Column({ nullable: true })
    translation!: string; // Turkish translation

    @Column({ nullable: true })
    pronunciation!: string; // IPA pronunciation

    @Column({ nullable: true, type: "text" })
    definition!: string; // English definition

    @Column({ nullable: true, type: "text" })
    example!: string; // Example sentence

    @Column({ nullable: true })
    category!: string; // Category (Business, Daily Life, Academic, etc.)

    @Column({
        type: "enum",
        enum: ["A1", "A2", "B1", "B2", "C1", "C2"],
        default: "B1"
    })
    difficulty!: CEFRLevel;

    @Column({
        type: "enum",
        enum: VocabularyStatus,
        default: VocabularyStatus.NEW
    })
    status!: VocabularyStatus;

    @Column({ default: false })
    isFavorite!: boolean;

    @CreateDateColumn()
    createdAt!: Date;
}