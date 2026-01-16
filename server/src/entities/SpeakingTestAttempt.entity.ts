import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from "typeorm";

@Entity("speaking_test_attempts")
export class SpeakingTestAttempt {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column()
  userId!: string;

  @Column({ default: "B1" })
  level!: string;

  @Column({ default: "general" })
  purpose!: string;

  @Column({ default: 0 })
  correctCount!: number;

  @Column({ default: 0 })
  incorrectCount!: number;

  @Column({ type: "longtext", nullable: true })
  evaluation!: string | null;

  @CreateDateColumn()
  createdAt!: Date;
}
