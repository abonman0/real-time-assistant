import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { Conversation } from "./Conversation.entity";

@Entity("messages")
export class Message {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column()
    conversationId!: string;

    @ManyToOne(() => Conversation, conversation => conversation.messages)
    @JoinColumn({ name: "conversationId" })
    conversation!: Conversation;

    @Column()
    role!: "user" | "ai";

    @Column("text")
    content!: string;

    // --- YENİ EKLENEN ANALİZ SÜTUNLARI ---
    // AI'ın kullanıcıya verdiği düzeltme/öneri (Sadece AI mesajlarında dolu olur)
    @Column("text", { nullable: true })
    feedback!: string; 

    // Puanları JSON formatında tutabiliriz { grammar: 90, fluency: 85 }
    // Veya ayrı ayrı:
    @Column({ nullable: true })
    grammarScore!: number;

    @Column({ nullable: true })
    pronunciationScore!: number;

    @Column({ nullable: true })
    fluencyScore!: number;
    // -------------------------------------

    @CreateDateColumn()
    createdAt!: Date;
}