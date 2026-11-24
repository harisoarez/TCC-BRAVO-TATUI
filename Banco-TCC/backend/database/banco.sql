CREATE DATABASE IF NOT EXISTS instituto_bravo;
USE instituto_bravo;

-- Tabela de login e dados básicos dos usuários (sem dependência de Firebase)
CREATE TABLE IF NOT EXISTS usuario_login (
  id_usuario INT PRIMARY KEY AUTO_INCREMENT,
  senha VARCHAR(255) NOT NULL,
  tipo_usuario ENUM('owner', 'admin', 'normal', 'aluno', 'professor') NOT NULL DEFAULT 'normal',
  email VARCHAR(85) UNIQUE NOT NULL,
  nome VARCHAR(100) NOT NULL,
  telefone VARCHAR(20),
  cpf VARCHAR(14),
  tipo_instrumento VARCHAR(255),
  autorizacao_imagem TINYINT DEFAULT 0,
  foto_url VARCHAR(255),
  descricao TEXT,
  data_cadastro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ultimo_acesso TIMESTAMP NULL,
  primeiro_acesso TINYINT DEFAULT 1,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  versao_sessao INT UNSIGNED NOT NULL DEFAULT 0
);

-- Tabela de cursos e valores de mensalidade
CREATE TABLE IF NOT EXISTS curso_mensalidade (
  idcurso INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL UNIQUE,
  valor_mensalidade DECIMAL(10,2) NOT NULL DEFAULT 180.00,
  ativo TINYINT(1) DEFAULT 1
);

-- Tabela de alunos
CREATE TABLE IF NOT EXISTS aluno (
  idaluno INT PRIMARY KEY AUTO_INCREMENT,
  CPF VARCHAR(14) UNIQUE,
  curso VARCHAR(255) DEFAULT 'Piano',
  desconto_porcentagem DECIMAL(5,2) DEFAULT 0.00,
  endereco_rua VARCHAR(100),
  endereco_numero VARCHAR(10),
  endereco_bairro VARCHAR(60),
  endereco_cidade VARCHAR(60),
  endereco_cep VARCHAR(10),
  data_nascimento DATE NULL,
  contrato_url VARCHAR(2048) NULL,
  usuario_login_id INT NOT NULL UNIQUE,
  FOREIGN KEY (usuario_login_id) 
    REFERENCES usuario_login(id_usuario)
    ON DELETE CASCADE
);

-- Tabela de professores
CREATE TABLE IF NOT EXISTS professor (
  idprofessor INT PRIMARY KEY AUTO_INCREMENT,
  CNPJ VARCHAR(18) UNIQUE,
  CPF VARCHAR(14) UNIQUE,
  usuario_login_id INT NOT NULL UNIQUE,
  FOREIGN KEY (usuario_login_id) 
    REFERENCES usuario_login(id_usuario)
    ON DELETE CASCADE
);

-- Tabela de responsáveis legais para alunos menores de idade
CREATE TABLE IF NOT EXISTS responsavel_legal (
  idResponsavel INT PRIMARY KEY AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL,
  telefone VARCHAR(20) NOT NULL,
  email VARCHAR(85) NOT NULL
);

-- Vínculo entre aluno e responsável legal
CREATE TABLE IF NOT EXISTS aluno_responsavel (
  aluno_idaluno INT NOT NULL,
  responsavel_legal_idResponsavel INT NOT NULL,
  parentesco VARCHAR(45) NOT NULL,
  responsavel_principal TINYINT DEFAULT 0,
  PRIMARY KEY (aluno_idaluno, responsavel_legal_idResponsavel),
  FOREIGN KEY (aluno_idaluno) 
    REFERENCES aluno(idaluno)
    ON DELETE CASCADE,
  FOREIGN KEY (responsavel_legal_idResponsavel) 
    REFERENCES responsavel_legal(idResponsavel)
    ON DELETE CASCADE
);

-- Tabela de agendamento de aulas
CREATE TABLE IF NOT EXISTS aula (
  idaula INT PRIMARY KEY AUTO_INCREMENT,
  titulo VARCHAR(100) NOT NULL,
  instrumento VARCHAR(45) NOT NULL,
  professor_idprofessor INT NOT NULL,
  aluno_idaluno INT NULL,
  sala INT NOT NULL,
  data_aula DATETIME NOT NULL,
  duracao_minutos INT DEFAULT 60,
  status ENUM('normal', 'reposicao', 'cancelada', 'experimental') DEFAULT 'normal',
  observacoes TEXT,
  recorrencia_id VARCHAR(50) NULL,
  INDEX idx_aula_recorrencia (recorrencia_id),
  FOREIGN KEY (professor_idprofessor) 
    REFERENCES professor(idprofessor)
    ON DELETE CASCADE,
  FOREIGN KEY (aluno_idaluno) 
    REFERENCES aluno(idaluno)
    ON DELETE SET NULL
);

-- Tabela de contas a receber (mensalidades / matrículas)
CREATE TABLE IF NOT EXISTS financeiro_recebimento (
  idfinanceiroRecebimento INT PRIMARY KEY AUTO_INCREMENT,
  data_vencimento DATE NOT NULL,
  data_pagamento DATETIME NULL,
  valor DECIMAL(10,2) NOT NULL,
  status_parcela ENUM('pendente', 'em_analise', 'pago', 'atrasado') DEFAULT 'pendente',
  forma_pagamento ENUM('pix', 'cartao', 'boleto', 'dinheiro') NULL,
  comprovante_url VARCHAR(255) NULL,
  pix_aberto CHAR(36) NULL,
  mes_referencia VARCHAR(20) NULL,
  aluno_idaluno INT NOT NULL,
  FOREIGN KEY (aluno_idaluno) 
    REFERENCES aluno(idaluno)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS financeiro_pix (
  referencia CHAR(36) PRIMARY KEY,
  recebimento_id INT NOT NULL,
  valor DECIMAL(10,2) NOT NULL,
  pagador_email VARCHAR(255) NOT NULL,
  ordem_id VARCHAR(64) UNIQUE NULL,
  pagamento_id VARCHAR(64) NULL,
  end_to_end_id VARCHAR(80) NULL,
  estado ENUM('criando', 'aguardando', 'encerrado', 'pago', 'revisao') NOT NULL DEFAULT 'criando',
  status_provedor VARCHAR(40) NULL,
  detalhe_provedor VARCHAR(60) NULL,
  confirmado_em DATETIME NULL,
  criado_em TIMESTAMP NULL DEFAULT NULL,
  FOREIGN KEY (recebimento_id) REFERENCES financeiro_recebimento(idfinanceiroRecebimento)
);

-- Tabela de contas a pagar (remuneração docente / despesas)
CREATE TABLE IF NOT EXISTS financeiro_pagamento (
  idfinanceiroPagamento INT PRIMARY KEY AUTO_INCREMENT,
  data_vencimento DATE NOT NULL,
  data_pagamento DATE NULL,
  valor DECIMAL(10,2) NOT NULL,
  status_parcela ENUM('pendente', 'pago', 'atrasado') DEFAULT 'pendente',
  forma_pagamento ENUM('pix', 'cartao', 'boleto', 'dinheiro') NULL,
  professor_idprofessor INT NOT NULL,
  FOREIGN KEY (professor_idprofessor) 
    REFERENCES professor(idprofessor)
    ON DELETE CASCADE
);

-- Tabela de itens do cardápio do Coffee Bravo
CREATE TABLE IF NOT EXISTS cardapio_item (
  id_item INT PRIMARY KEY AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL,
  descricao TEXT,
  preco DECIMAL(10,2) NOT NULL,
  categoria VARCHAR(50) NOT NULL,
  imagem_url VARCHAR(500) NULL,
  disponivel TINYINT(1) DEFAULT 1,
  destaque TINYINT(1) DEFAULT 0,
  ordem INT DEFAULT 0,
  data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  data_atualizacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabela de instrumentos musicais (Aulas no IMBT e Formações de Eventos)
CREATE TABLE IF NOT EXISTS instrumento (
  id_instrumento INT PRIMARY KEY AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL,
  categoria VARCHAR(60) NOT NULL,
  icone VARCHAR(50) DEFAULT '',
  imagem_url VARCHAR(500) NULL,
  descricao TEXT,
  disponivel_aulas TINYINT(1) DEFAULT 1,
  disponivel_eventos TINYINT(1) DEFAULT 1,
  ativo TINYINT(1) DEFAULT 1,
  ordem INT DEFAULT 0,
  data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  data_atualizacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS agenda_bloqueio (
  id TINYINT PRIMARY KEY
) ENGINE=InnoDB;
INSERT IGNORE INTO agenda_bloqueio (id) VALUES (1);

CREATE TABLE IF NOT EXISTS recuperacao_senha (
  usuario_id INT PRIMARY KEY,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expira_em DATETIME NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuario_login (id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sessao_web (
  id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  dados MEDIUMTEXT NOT NULL,
  expira_em BIGINT NOT NULL,
  INDEX idx_sessao_expira (expira_em)
) ENGINE=InnoDB;
