<?php

namespace App\Entity;

use App\Repository\UserPhpRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: UserPhpRepository::class)]
#[ORM\Table(name: "users")]
#[UniqueEntity(field: ['email'], message: 'Email already registered.')]
#[UniqueEntity(field: ['id'], message: 'Id exists, Try again.')]
class UserPhp
{
    #[ORM\Id]
    #[ORM\Column(length: 50, type: 'string')]
    private ?string $id = null;

    #[ORM\Column(length: 150)]
    #[Assert\NotBlank]
    #[Assert\Length(max: 150)]
    private ?string $full_name = null;

    #[ORM\Column(length: 150)]
    #[Assert\NotBlank]
    #[Assert\Email]
    #[Assert\Length(max: 150)]
    private ?string $email = null;

    #[ORM\Column]
    private ?bool $is_active = null;

    #[ORM\Column]
    private ?bool $is_verified = null;

    #[ORM\Column]
    private ?\DateTimeImmutable $created_at = null;

    #[ORM\Column]
    private ?\DateTimeImmutable $updated_at = null;

    public function getId(): ?string { return $this->id; }
    public function getFullName(): ?string { return $this->full_name; }
    public function getEmail(): ?string { return $this->email; }
    public function isActive(): ?bool { return $this->is_active; }
    public function isVerified(): ?bool { return $this->is_verified; }
    public function getCreatedAt(): ?\DateTimeImmutable { return $this->created_at; }
    public function getUpdatedAt(): ?\DateTimeImmutable { return $this->updated_at; }

    public function setId(string $id): static { $this->id = $id; return $this; }
    public function setFullName(string $full_name): static { $this->full_name = $full_name; return $this; }
    public function setEmail(string $email): static { $this->email = $email; return $this; }
    public function setIsActive(bool $is_active): static { $this->is_active = $is_active; return $this; }
    public function setIsVerified(bool $is_verified): static { $this->is_verified = $is_verified; return $this; }
    public function setCreatedAt(\DateTimeImmutable $created_at): static { $this->created_at = $created_at; return $this; }
    public function setUpdatedAt(\DateTimeImmutable $updated_at): static { $this->updated_at = $updated_at; return $this; }


    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'fullName' => $this->full_name,
            'email' => $this->email,
            'isActive' => $this->is_active,
            'isVerified' => $this->is_verified,
            'createdAt' => $this->created_at?->format(\DateTimeInterface::ATOM),
            'updatedAt' => $this->updated_at?->format(\DateTimeInterface::ATOM),
        ];
    }

}

