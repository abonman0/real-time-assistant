import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from "typeorm";
import { User } from "./User.entity";

export enum VocabularyStatus {
    NEW = "new",
    LEARNING = "learning",
    MASTERED = "mastered"
}

@Entity("user_vocabulary") // MySQL'deki tablo adın
export class UserVocabulary {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column()
    userId!: string;

    @ManyToOne(() => User, user => user.vocabulary, { onDelete: 'CASCADE' })
    @JoinColumn({ name: "userId" })
    user!: User;

    @Column()
    word!: string;

    @Column({ nullable: true })
    definition!: string;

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