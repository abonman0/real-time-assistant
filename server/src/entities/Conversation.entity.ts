import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, JoinColumn } from "typeorm";
import { User } from "./User.entity";
import { Message } from "./Message.entity";

@Entity("conversations")
export class Conversation {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column()
    userId!: string;

    @Column({ nullable: true })
    title!: string;

    // Kullanıcı ile ilişki (Bir kullanıcı -> Çok Sohbet)
    @ManyToOne(() => User, user => user.conversations)
    @JoinColumn({ name: "userId" })
    user!: User;

    // Mesajlar ile ilişki (Bir Sohbet -> Çok Mesaj)
    @OneToMany(() => Message, message => message.conversation)
    messages!: Message[];

    @Column({ default: "free" }) // 'free', 'guided', 'interview' vb.
    mode!: string;

    @Column({ nullable: true })
    level!: string; // A1, B2 vb.

    @Column({ default: "active" }) // 'active', 'completed', 'ended'
    status!: string;

    @CreateDateColumn()
    startedAt!: Date;

    @Column({ nullable: true })
    endedAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}